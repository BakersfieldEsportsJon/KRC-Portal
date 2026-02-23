import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { config } from './index.js';

const PgStore = connectPgSimple(session);

export const sessionMiddleware = session({
  store: new PgStore({
    conString: config.databaseUrl,
    tableName: 'user_sessions',
    createTableIfMissing: true,
  }),
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    maxAge: 8 * 60 * 60 * 1000,
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
  },
  proxy: config.nodeEnv === 'production',
});
