// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

// Week 14: on Render the database is one DATABASE_URL, so the five DB_ keys
// are only required when there is no DATABASE_URL.
const DB_KEYS = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const REQUIRED = [...(process.env.DATABASE_URL ? [] : DB_KEYS), 'HUB_API_KEY', 'JWT_SECRET', 'CORS_ORIGINS'];
const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

const nodeEnv = process.env.NODE_ENV || 'development';

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  // Week 12: read by the kit's src/security/token.js and password.js.
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  bcryptRounds: 10,
  // Week 14: the browser addresses allowed to call the API, e.g. "http://localhost:5173,https://hub.example".
  corsOrigins: process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
  db: {
    url: process.env.DATABASE_URL,          // Week 14: when set, it wins over the five DB_ keys
    ssl: process.env.DB_SSL === 'true',     // Week 14: true when the database asks for SSL
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    // Week 14: Jest runs with NODE_ENV=test and gets its own database, so a test run
    // never touches your development data.
    name: nodeEnv === 'test' ? `${process.env.DB_NAME}_test` : process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};
