import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable } from '@nestjs/common';
import axios from 'axios';
import type { Cache } from 'cache-manager';

@Injectable()
export class UpcomingService {
  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  async getUpcomingMovies() {
    const cacheKey = 'movies:upcoming';
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) return cached;

    try {
      const { data } = await axios.get(
        'https://api.themoviedb.org/3/movie/upcoming?language=en-US&page=1',
        {
          headers: {
            Authorization: `Bearer ${process.env.TMDB_API_KEY_1}`,
            accept: 'application/json',
          },
        },
      );

      const response = { success: true, movies: data.results };
      await this.cacheManager.set(cacheKey, response, 10 * 60 * 1000);
      return response;
    } catch (error) {
      console.error(error.message);
      return { success: false, message: 'Failed to fetch upcoming movies' };
    }
  }
}
