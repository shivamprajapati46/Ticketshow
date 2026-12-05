import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class HttpLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('API');

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl } = req;
    const start = Date.now();

    this.logger.log(`[RUNNING] ${method} ${originalUrl}`);

    res.on('finish', () => {
      const duration = Date.now() - start;
      const status = res.statusCode;

      if (status >= 400) {
        this.logger.error(`[FAILED]  ${method} ${originalUrl} -> ${status} (${duration}ms)`);
      } else {
        this.logger.log(`[SUCCESS] ${method} ${originalUrl} -> ${status} (${duration}ms)`);
      }
    });

    next();
  }
}
