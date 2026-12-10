import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../middleware/auth.guard';
import { ReviewSummariesService } from './review-summaries.service';
import { ReviewsService } from './reviews.service';

@Controller('reviews')
export class ReviewsController {
  constructor(
    private reviewsService: ReviewsService,
    private reviewSummariesService: ReviewSummariesService,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
  create(@Req() req: any, @Body() body: { bookingId: string; rating: number; comment?: string }) {
    return this.reviewsService.createOrUpdate(req.user.id, body);
  }

  @Get('mine')
  @UseGuards(AuthGuard)
  getMine(@Req() req: any) {
    return this.reviewsService.getMine(req.user.id);
  }

  // AI-written "Audiences say" summary. Separate from the reviews so the page
  // never waits on it.
  @Get('movie/:movieId/summary')
  getSummary(@Param('movieId') movieId: string) {
    return this.reviewSummariesService.getForMovie(movieId);
  }

  @Get('movie/:movieId')
  getForMovie(@Param('movieId') movieId: string) {
    return this.reviewsService.getForMovie(movieId);
  }
}
