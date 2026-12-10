import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true })
export class Review {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: any;

  // TMDB movie id, same as Movie._id
  @Prop({ required: true, index: true })
  movie: string;

  @Prop({ type: Types.ObjectId, ref: 'Booking', required: true })
  booking: any;

  @Prop({ required: true, min: 1, max: 5 })
  rating: number;

  @Prop({ type: String, default: '', maxlength: 500, trim: true })
  comment: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);
// One review per ticket; booking again for another show lets people review again
ReviewSchema.index({ user: 1, booking: 1 }, { unique: true });
