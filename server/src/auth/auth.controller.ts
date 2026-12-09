import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthGuard } from '../middleware/auth.guard';
import { AuthService } from './auth.service';
import { LoginDto, RefreshTokenDto, RegisterDto } from './dto/auth.dto';

const REFRESH_COOKIE_NAME = 'refreshToken';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {}

  private setRefreshCookie(res: Response, refreshToken: string) {
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      maxAge: SEVEN_DAYS_MS,
    });
  }

  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.register(dto);
    this.setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(dto);
    this.setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Body() dto: RefreshTokenDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = dto?.refreshToken || req.cookies?.[REFRESH_COOKIE_NAME];
    const result = await this.authService.refreshTokens(token);
    this.setRefreshCookie(res, result.refreshToken);
    return result;
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  async logout(@Req() req: any, @Res({ passthrough: true }) res: Response) {
    res.clearCookie(REFRESH_COOKIE_NAME);
    return this.authService.logout(req.user.id);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  getMe(@Req() req: any) {
    return this.authService.getMe(req.user.id);
  }

  @Get('google')
  googleLogin(@Res() res: Response) {
    return res.redirect(this.authService.getGoogleAuthUrl());
  }

  @Get('google/callback')
  async googleCallback(@Query('code') code: string, @Res() res: Response) {
    const { accessToken, refreshToken } = await this.authService.handleGoogleCallback(code);
    this.setRefreshCookie(res, refreshToken);
    const clientUrl = (
      this.configService.get<string>('CLIENT_URL') || 'http://localhost:5173'
    ).replace(/\/+$/, '');
    return res.redirect(`${clientUrl}/oauth-success?accessToken=${encodeURIComponent(accessToken)}`);
  }

  @Get('facebook')
  facebookLogin(@Res() res: Response) {
    return res.redirect(this.authService.getFacebookAuthUrl());
  }

  @Get('facebook/callback')
  async facebookCallback(@Query('code') code: string, @Res() res: Response) {
    const { accessToken, refreshToken } = await this.authService.handleFacebookCallback(code);
    this.setRefreshCookie(res, refreshToken);
    const clientUrl = (
      this.configService.get<string>('CLIENT_URL') || 'http://localhost:5173'
    ).replace(/\/+$/, '');
    return res.redirect(`${clientUrl}/oauth-success?accessToken=${encodeURIComponent(accessToken)}`);
  }
}
