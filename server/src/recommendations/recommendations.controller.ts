import { Body, Controller, Get, Post, Put, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../middleware/auth.guard';
import { RecommendationsService } from './recommendations.service';

@Controller('recommendations')
@UseGuards(AuthGuard)
export class RecommendationsController {
  constructor(private recommendationsService: RecommendationsService) {}

  @Get()
  getForMe(@Req() req: any) {
    return this.recommendationsService.getForUser(req.user.id);
  }

  @Put('genres')
  setGenres(@Req() req: any, @Body('genres') genres: number[]) {
    return this.recommendationsService.setPreferredGenres(req.user.id, genres);
  }

  @Post('search')
  recordSearch(@Req() req: any, @Body('query') query: string) {
    return this.recommendationsService.recordSearch(req.user.id, query);
  }
}
