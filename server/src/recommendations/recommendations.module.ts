import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Booking, BookingSchema } from '../bookings/schemas/booking.schema';
import { Movie, MovieSchema } from '../shows/schemas/movie.schema';
import { Show, ShowSchema } from '../shows/schemas/show.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { RecommendationsController } from './recommendations.controller';
import { RecommendationsService } from './recommendations.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: Show.name, schema: ShowSchema },
      { name: Movie.name, schema: MovieSchema },
    ]),
  ],
  controllers: [RecommendationsController],
  providers: [RecommendationsService],
})
export class RecommendationsModule {}
