import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BookingsService } from './bookings.services';
import { AuthGuard } from './../middleware/auth.guard';
import { AdminGuard } from './../middleware/admin.guard';

@Controller('bookings')
@UseGuards(AuthGuard)
export class BookingsController {
  constructor(private bookingService: BookingsService) {}

  @Post('create')
  createBooking(@Req() req: any, @Body() body: any) {
    return this.bookingService.createBooking(req.user.id, body, req.headers.origin);
  }

  @Post('verify-payment')
  verifyPayment(@Req() req: any, @Body('sessionId') sessionId: string) {
    return this.bookingService.verifyPayment(req.user.id, sessionId);
  }

  @Post('check-in')
  @UseGuards(AdminGuard)
  checkIn(@Body('code') code: string) {
    return this.bookingService.checkInWithEntryCode(code);
  }

  @Delete(':bookingId')
  cancelUnpaidBooking(@Req() req: any, @Param('bookingId') bookingId: string) {
    return this.bookingService.cancelUnpaidBooking(req.user.id, bookingId);
  }

  @Get('seats/:showId')
  getSeats(@Param('showId') showId: string) {
    return this.bookingService.getOccupiedSeats(showId);
  }
}
