import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ timestamps: true })
export class Notification {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  message: string;

  @Prop({ required: true })
  movieId: string;

  @Prop({ type: String, default: '' })
  posterPath?: string;

  @Prop({ type: [String], default: [] })
  readBy: string[];

  // Set for notifications meant for one person (booking updates).
  // Empty means everyone sees it (new show announcements).
  @Prop({ type: String, default: null, index: true })
  user?: string | null;

  @Prop({ type: String, default: null })
  bookingId?: string | null;

  // 'show' for announcements, 'booking' for booking status updates
  @Prop({ type: String, default: 'show' })
  kind?: string;

  createdAt?: Date;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
NotificationSchema.index({ createdAt: -1 });
