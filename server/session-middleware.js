const expressSession = require('express-session');
const connectPgSimple = require('connect-pg-simple');

const db = require('./database');

const PgStore = connectPgSimple(expressSession);

const sessionMiddleware = expressSession({
  cookie: {
    sameSite: true
  },
  resave: false,
  rolling: true,
  store: new PgStore({
    pool: db,
    tableName: 'session',
    createTableIfMissing: true,
    ttl: 28800
  }),
  saveUninitialized: false,
  secret: process.env.SESSION_SECRET
});

module.exports = sessionMiddleware;
