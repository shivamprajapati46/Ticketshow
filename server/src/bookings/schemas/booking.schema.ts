import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type BookingStatus = 'pending' | 'confirmed';

@Schema({ timestamps: true })
export class Booking {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: any;

  @Prop({ type: Types.ObjectId, ref: 'Show', required: true })
  show: any;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true, type: Array })
  bookedSeats: string[];

  @Prop({ default: false })
  isPaid: boolean;

  @Prop({ type: String, enum: ['pending', 'confirmed'], default: 'pending' })
  status: BookingStatus;

  @Prop({ type: String, default: '' })
  paymentLink?: string | null;

  // Set when theatre staff scan the entry QR, so a code can only be used once
  @Prop({ type: Date, default: null })
  checkedInAt?: Date | null;

  // Set once the post-show review request has been sent (or skipped)
  @Prop({ type: Date, default: null })
  reviewRequestedAt?: Date | null;

  // Client-generated key for one "Pay" attempt. Repeating the request with the
  // same key returns this booking instead of creating a second one.
  @Prop({ type: String })
  idempotencyKey?: string;

  // Stripe Checkout session for this booking, so the hold can close it
  @Prop({ type: String, default: '' })
  stripeSessionId?: string;

  // Seats are held until this time; after it the hold is released
  @Prop({ type: Date, default: null })
  paymentExpiresAt?: Date | null;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);
BookingSchema.index({ user: 1, createdAt: -1 });
BookingSchema.index({ isPaid: 1, createdAt: 1 });
BookingSchema.index({ isPaid: 1, paymentExpiresAt: 1 });
BookingSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } },
);
