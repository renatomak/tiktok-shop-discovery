import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import productRoutes from './routes/productRoutes';
import { errorHandler } from './middlewares/errorHandler';
import { notFound } from './middlewares/notFound';

export function createApp(): Application {
  const app = express();

  /* ------------------------------------------------------------------ */
  /* Global middleware                                                     */
  /* ------------------------------------------------------------------ */
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  if (!env.isTest) {
    app.use(morgan(env.isDev ? 'dev' : 'combined'));
  }

  /* ------------------------------------------------------------------ */
  /* Health check                                                          */
  /* ------------------------------------------------------------------ */
  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      env: env.nodeEnv,
      timestamp: new Date().toISOString(),
    });
  });

  /* ------------------------------------------------------------------ */
  /* API routes                                                            */
  /* ------------------------------------------------------------------ */
  app.use('/api/products', productRoutes);

  /* ------------------------------------------------------------------ */
  /* Error handling (must be last)                                         */
  /* ------------------------------------------------------------------ */
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
