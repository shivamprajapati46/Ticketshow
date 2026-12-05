import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminGuard } from '../middleware/admin.guard';
import { AuthGuard } from '../middleware/auth.guard';

@Controller('admin')
@UseGuards(AuthGuard, AdminGuard)
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('is-admin')
  isAdmin() {
    return this.adminService.isAdmin();
  }

  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get('analytics')
  getAnalytics(
    @Query('movieId') movieId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.adminService.getAnalytics({ movieId, startDate, endDate });
  }

  @Get('all-shows')
  getAllShows() {
    return this.adminService.getAllShows();
  }

  @Get('all-bookings')
  getAllBookings() {
    return this.adminService.getAllBookings();
  }
}
