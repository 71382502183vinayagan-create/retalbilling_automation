import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  PORT: process.env.PORT || 5000,
  JWT_SECRET: process.env.JWT_SECRET || 'super-secret-retail-billing-jwt-key-2026',
  JWT_EXPIRES_IN: '24h',
};
