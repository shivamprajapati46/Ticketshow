import { Controller, Get, Param, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ShowsService } from './shows.services';
import { AdminGuard } from './../middleware/admin.guard';
import { AuthGuard } from './../middleware/auth.guard';

@Controller('shows')
export class ShowsController {
  constructor(private showsService: ShowsService) {}

  @Get('now-playing')
  @UseGuards(AuthGuard, AdminGuard)
  getNowPlaying(@Query('page') page = '1', @Query('limit') limit = '10') {
    return this.showsService.getNowPlayingMovies(Number(page) || 1, Number(limit) || 10);
  }

  @Post('add')
  @UseGuards(AuthGuard, AdminGuard)
  addShow(@Body() body) {
    return this.showsService.addShow(body);
  }

  @Get('all')
  getShows() {
    return this.showsService.getShows();
  }

  @Get('search')
  searchShows(@Query('q') q = '') {
    return this.showsService.searchShows(q);
  }

  @Get(':movieId')
  getShow(@Param('movieId') movieId: string) {
    return this.showsService.getShow(movieId);
  }
}
