import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { StripeController } from './stripe.controller';

@Module({
  imports: [BookingsModule],
  controllers: [StripeController],
})
export class PaymentsModule {}
