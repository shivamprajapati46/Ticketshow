import * as dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { json, raw } from 'body-parser';
import express from 'express';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  // Stripe webhook raw body
  app.getHttpAdapter().getInstance().post(
    '/stripe/webhook',
    raw({ type: 'application/json' }),
    (req, res, next) => next(),
  );
  app.use('/stripe/webhook', express.raw({ type: '*/*' }));

  // normal json parser for other routes
  app.use(json());

  const allowedOrigin = (
    process.env.CLIENT_URL || 'http://localhost:5173'
  ).replace(/\/+$/, '');

  app.enableCors({
    origin: allowedOrigin,
    credentials: true,
  });

  await app.listen(process.env.PORT || 3000);
  console.log(`Server is running on port ${process.env.PORT || 3000}`);
}

bootstrap();
