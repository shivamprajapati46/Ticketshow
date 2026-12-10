import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

// One AI-written "Audiences say" summary per movie, rebuilt when its reviews change
@Schema({ timestamps: true })
export class ReviewSummary {
  // TMDB movie id, same as Review.movie
  @Prop({ required: true, unique: true })
  movie: string;

  @Prop({ type: String, default: '' })
  summary: string;

  @Prop({ type: [String], default: [] })
  liked: string[];

  @Prop({ type: [String], default: [] })
  disliked: string[];

  // Number of written reviews the summary was built from
  @Prop({ default: 0 })
  reviewCount: number;

  // Identifies the set of reviews the summary was built from. When the
  // current reviews give a different value, the summary is out of date.
  @Prop({ type: String, default: '' })
  fingerprint: string;

  @Prop({ type: String, default: '' })
  model: string;

  @Prop({ type: Date, default: null })
  generatedAt: Date | null;

  // Held while one request writes the summary, so visitors arriving at the
  // same time don't each pay for their own API call
  @Prop({ type: Date, default: null })
  generatingUntil: Date | null;

  @Prop({ type: Date, default: null })
  lastAttemptAt: Date | null;
}

export const ReviewSummarySchema = SchemaFactory.createForClass(ReviewSummary);
