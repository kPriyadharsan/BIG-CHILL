export interface AppConfig {
  allowedOrigins: string[];
  currency: string;
  nodeEnv: string;
  isProduction: boolean;
}

export function getConfig(): AppConfig {
  const rawOrigins = process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173';
  const allowedOrigins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const currency = (process.env.ORDER_CURRENCY ?? 'USD').trim().toUpperCase();
  const nodeEnv = process.env.NODE_ENV ?? 'development';

  return {
    allowedOrigins,
    currency: /^[A-Z]{3}$/.test(currency) ? currency : 'USD',
    nodeEnv,
    isProduction: nodeEnv === 'production',
  };
}
