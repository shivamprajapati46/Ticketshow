import { Controller, Get, Post, Req, Body, UseGuards } from '@nestjs/common';
import { UsersService } from './users.services';
import { AuthGuard } from './../middleware/auth.guard';

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('bookings')
  async getUserBookings(@Req() req: any) {
    return this.usersService.getUserBookings(req.user.id);
  }

  @Post('update-favorite')
  async updateFavorite(@Req() req: any, @Body() body: { movieId: string }) {
    return this.usersService.updateFavorite(req.user.id, body.movieId);
  }

  @Get('favorites')
  async getFavorites(@Req() req: any) {
    return this.usersService.getFavorites(req.user.id);
  }
}
