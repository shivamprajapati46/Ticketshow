import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Booking, BookingSchema } from '../bookings/schemas/booking.schema';
import { Movie, MovieSchema } from '../shows/schemas/movie.schema';
import { ReviewSummariesService } from './review-summaries.service';
import { ReviewSummary, ReviewSummarySchema } from './schemas/review-summary.schema';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { Review, ReviewSchema } from './schemas/review.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Review.name, schema: ReviewSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: ReviewSummary.name, schema: ReviewSummarySchema },
      { name: Movie.name, schema: MovieSchema },
    ]),
  ],
  controllers: [ReviewsController],
  providers: [ReviewsService, ReviewSummariesService],
})
export class ReviewsModule {}
