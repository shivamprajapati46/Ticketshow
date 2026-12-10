import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserRole = 'user' | 'agent' | 'admin';
export type AuthProvider = 'local' | 'google' | 'facebook';

@Schema({ timestamps: true })
export class User extends Document {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ type: String, default: null, select: false })
  password?: string | null;

  @Prop({ type: String, default: '' })
  image: string;

  @Prop({ type: String, enum: ['user', 'agent', 'admin'], default: 'user' })
  role: UserRole;

  @Prop({ type: String, enum: ['local', 'google', 'facebook'], default: 'local' })
  provider: AuthProvider;

  @Prop({ type: String, default: undefined, sparse: true, unique: true })
  googleId?: string;

  @Prop({ type: String, default: undefined, sparse: true, unique: true })
  facebookId?: string;

  @Prop({ type: String, default: null, select: false })
  refreshTokenHash?: string | null;

  @Prop({ type: [String], default: [] })
  favorites: string[];

  // TMDB genre ids the person picked for recommendations
  @Prop({ type: [Number], default: [] })
  preferredGenres: number[];

  // Latest search terms, newest first, used for recommendations
  @Prop({ type: [String], default: [] })
  recentSearches: string[];
}

export const UserSchema = SchemaFactory.createForClass(User);
