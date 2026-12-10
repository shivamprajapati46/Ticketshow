import { Controller, Get, Logger, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { AuthGuard } from '../middleware/auth.guard';
import { NotificationsService } from './notifications.service';
import { ReviewsService } from '../reviews/reviews.service';

@Controller('notifications')
@UseGuards(AuthGuard)
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);

  constructor(
    private notificationsService: NotificationsService,
    private moduleRef: ModuleRef,
  ) {}

  @Get()
  async getUserNotifications(@Req() req: any) {
    // Looked up lazily: ReviewsModule depends on this global module
    try {
      const reviews = this.moduleRef.get(ReviewsService, { strict: false });
      await reviews.requestReviewsForUser(req.user.id);
    } catch (err) {
      this.logger.warn(`Review request check skipped: ${(err as Error).message}`);
    }
    return this.notificationsService.getUserNotifications(req.user.id);
  }

  @Patch('read-all')
  markAllAsRead(@Req() req: any) {
    return this.notificationsService.markAllAsRead(req.user.id);
  }

  @Patch(':id/read')
  markAsRead(@Req() req: any, @Param('id') id: string) {
    return this.notificationsService.markAsRead(req.user.id, id);
  }
}
