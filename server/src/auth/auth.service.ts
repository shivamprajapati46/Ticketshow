import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import axios from 'axios';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { Model } from 'mongoose';
import { AuthProvider, User, UserRole } from '../users/schemas/user.schema';
import { LoginDto, RegisterDto } from './dto/auth.dto';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: 'access' | 'refresh';
}

interface OAuthProfile {
  provider: Exclude<AuthProvider, 'local'>;
  providerIdField: 'googleId' | 'facebookId';
  providerId: string;
  email: string;
  name: string;
  image: string;
}

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private readonly oauthCodeCache = new Map<
    string,
    Promise<{ user: any; accessToken: string; refreshToken: string }>
  >();

  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    private configService: ConfigService,
  ) {}

  async onModuleInit() {
    await this.ensureAdminSeed();
  }

  /**
   * One-time admin seed: creates or promotes a single admin from env vars
   * if no admin account exists yet.
   */
  private async ensureAdminSeed() {
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL')?.trim().toLowerCase();
    const adminPassword = this.configService.get<string>('ADMIN_PASSWORD');
    const adminName = this.configService.get<string>('ADMIN_NAME') || 'Admin';

    if (!adminEmail || !adminPassword) return;

    const existingAdmin = await this.userModel.findOne({ role: 'admin' });
    if (existingAdmin) return;

    const existingUser = await this.userModel.findOne({ email: adminEmail });
    if (existingUser) {
      existingUser.role = 'admin';
      await existingUser.save();
      this.logger.log(`Promoted existing user ${adminEmail} to admin`);
      return;
    }

    const hashedPassword = await bcrypt.hash(adminPassword, SALT_ROUNDS);
    await this.userModel.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
      provider: 'local',
      image: '',
    });
    this.logger.log(`Seeded initial admin user: ${adminEmail}`);
  }

  private sanitizeUser(user: User) {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role,
      provider: user.provider,
    };
  }

  private async issueTokens(user: User) {
    const accessSecret = this.configService.get<string>('JWT_SECRET')!;
    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET')!;
    const accessExpiresIn = this.configService.get<string>('JWT_EXPIRES_IN') || '15m';
    const refreshExpiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';

    const basePayload = {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(
      { ...basePayload, type: 'access' },
      accessSecret,
      { expiresIn: accessExpiresIn as jwt.SignOptions['expiresIn'] },
    );

    const refreshToken = jwt.sign(
      { ...basePayload, type: 'refresh' },
      refreshSecret,
      { expiresIn: refreshExpiresIn as jwt.SignOptions['expiresIn'] },
    );

    user.refreshTokenHash = await bcrypt.hash(refreshToken, SALT_ROUNDS);
    await user.save();

    return { accessToken, refreshToken };
  }

  async register(dto: RegisterDto) {
    const email = dto.email?.trim().toLowerCase();
    if (!dto.name?.trim() || !email || !dto.password) {
      throw new BadRequestException('Name, email, and password are required');
    }

    const existing = await this.userModel.findOne({ email });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const hashedPassword = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = await this.userModel.create({
      name: dto.name.trim(),
      email,
      password: hashedPassword,
      role: 'user',
      provider: 'local',
      image: '',
    });

    const tokens = await this.issueTokens(user);
    return {
      success: true,
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email?.trim().toLowerCase();
    if (!email || !dto.password) {
      throw new BadRequestException('Email and password are required');
    }

    const user = await this.userModel.findOne({ email }).select('+password');
    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.issueTokens(user);
    return {
      success: true,
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async refreshTokens(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET')!;
    let payload: JwtPayload;
    try {
      payload = jwt.verify(refreshToken, refreshSecret) as JwtPayload;
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }

    const user = await this.userModel.findById(payload.sub).select('+refreshTokenHash');
    if (!user || !user.refreshTokenHash) {
      throw new UnauthorizedException('Session expired');
    }

    const isMatch = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokens = await this.issueTokens(user);
    return {
      success: true,
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async logout(userId: string) {
    await this.userModel.findByIdAndUpdate(userId, { refreshTokenHash: null });
    return { success: true, message: 'Logged out' };
  }

  async getMe(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');
    return { success: true, user: this.sanitizeUser(user) };
  }

  private async upsertOAuthUser(profile: OAuthProfile) {
    let user = await this.userModel.findOne({
      $or: [
        { [profile.providerIdField]: profile.providerId },
        { email: profile.email.toLowerCase() },
      ],
    });

    if (user) {
      if (!user[profile.providerIdField]) {
        user[profile.providerIdField] = profile.providerId;
      }
      if (!user.image && profile.image) {
        user.image = profile.image;
      }
      await user.save();
    } else {
      user = await this.userModel.create({
        name: profile.name,
        email: profile.email.toLowerCase(),
        image: profile.image || '',
        role: 'user',
        provider: profile.provider,
        [profile.providerIdField]: profile.providerId,
      });
    }

    const tokens = await this.issueTokens(user);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  getGoogleAuthUrl(): string {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const redirectUri = this.configService.get<string>('GOOGLE_CALLBACK_URL');
    if (!clientId || !redirectUri) {
      throw new BadRequestException('Google OAuth is not configured');
    }

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'consent',
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  private runWithCodeDedupe(
    code: string,
    handler: () => Promise<{ user: any; accessToken: string; refreshToken: string }>,
  ) {
    const existing = this.oauthCodeCache.get(code);
    if (existing) return existing;

    const promise = handler().finally(() => {
      setTimeout(() => this.oauthCodeCache.delete(code), 15000);
    });
    this.oauthCodeCache.set(code, promise);
    return promise;
  }

  async handleGoogleCallback(code: string) {
    if (!code) throw new BadRequestException('Missing Google authorization code');

    return this.runWithCodeDedupe(`google:${code}`, async () => {
      const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID')!;
      const clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET')!;
      const redirectUri = this.configService.get<string>('GOOGLE_CALLBACK_URL')!;

      try {
        const tokenRes = await axios.post(
          'https://oauth2.googleapis.com/token',
          new URLSearchParams({
            code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
          }).toString(),
          { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
        );

        const profileRes = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenRes.data.access_token}` },
        });

        const { sub, email, name, picture } = profileRes.data;
        if (!email) throw new BadRequestException('Google account has no email');

        return this.upsertOAuthUser({
          provider: 'google',
          providerIdField: 'googleId',
          providerId: sub,
          email,
          name: name || email.split('@')[0],
          image: picture || '',
        });
      } catch (err: any) {
        const detail = err?.response?.data || err?.message;
        this.logger.error('Google OAuth callback failed:', detail);
        if (err instanceof BadRequestException) throw err;
        throw new BadRequestException(
          err?.response?.data?.error_description || 'Google OAuth failed',
        );
      }
    });
  }

  getFacebookAuthUrl(): string {
    const appId = this.configService.get<string>('FACEBOOK_APP_ID');
    const redirectUri = this.configService.get<string>('FACEBOOK_CALLBACK_URL');
    if (!appId || !redirectUri) {
      throw new BadRequestException('Facebook OAuth is not configured');
    }

    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      scope: 'email,public_profile',
      response_type: 'code',
    });

    return `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`;
  }

  async handleFacebookCallback(code: string) {
    if (!code) throw new BadRequestException('Missing Facebook authorization code');

    return this.runWithCodeDedupe(`facebook:${code}`, async () => {
      const appId = this.configService.get<string>('FACEBOOK_APP_ID')!;
      const appSecret = this.configService.get<string>('FACEBOOK_APP_SECRET')!;
      const redirectUri = this.configService.get<string>('FACEBOOK_CALLBACK_URL')!;

      try {
        const tokenRes = await axios.get('https://graph.facebook.com/v19.0/oauth/access_token', {
          params: {
            client_id: appId,
            client_secret: appSecret,
            redirect_uri: redirectUri,
            code,
          },
        });

        const profileRes = await axios.get('https://graph.facebook.com/me', {
          params: {
            fields: 'id,name,email,picture.type(large)',
            access_token: tokenRes.data.access_token,
          },
        });

        const { id, name, email, picture } = profileRes.data;
        if (!email) {
          throw new BadRequestException('Facebook account did not provide an email');
        }

        return this.upsertOAuthUser({
          provider: 'facebook',
          providerIdField: 'facebookId',
          providerId: id,
          email,
          name: name || email.split('@')[0],
          image: picture?.data?.url || '',
        });
      } catch (err: any) {
        const detail = err?.response?.data || err?.message;
        this.logger.error('Facebook OAuth callback failed:', detail);
        if (err instanceof BadRequestException) throw err;
        throw new BadRequestException(
          err?.response?.data?.error?.message || 'Facebook OAuth failed',
        );
      }
    });
  }
}
