// Builds the Express app. Does NOT start listening - server.js does that.
const path = require('path');
const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

// Week 14: on Render the API sits behind one proxy. Trust it, so req.ip and
// req.protocol are the caller's, not the proxy's.
app.set('trust proxy', 1);

// Middleware runs in this order for every request.
if (env.nodeEnv !== 'test') app.use(morgan('dev'));   // 1. one log line per request
// 2. helmet sets safe response headers. cross-origin lets a game page on another
//    address show the cover pictures in /uploads.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// 3. CORS: a browser may call this API only from an address listed in CORS_ORIGINS.
//    No Origin header (curl, Postman, the Hub's server) is not a browser: allowed.
app.use(cors({ origin: (origin, done) => done(null, !origin || env.corsOrigins.includes(origin)) }));
app.use(express.json());                              // 4. turn the JSON body into req.body

// Week 13: uploaded pictures, e.g. /uploads/covers/set-1-<uuid>.png
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Hub Contract: every endpoint lives under /api/v1
app.use('/api/v1', routes);                           // 5. the routes

app.use(notFound);                                    // 6. no route matched
app.use(errorHandler);                                // 7. something was thrown

module.exports = app;
