import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: parseInt(process.env.PORT ?? '3000', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isDev: (process.env.NODE_ENV ?? 'development') === 'development',
  isProd: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  pagination: {
    defaultSize: parseInt(process.env.PAGE_SIZE_DEFAULT ?? '10', 10),
    maxSize: parseInt(process.env.PAGE_SIZE_MAX ?? '100', 10),
  },
} as const;
