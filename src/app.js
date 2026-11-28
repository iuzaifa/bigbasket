const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const config = require('./config');
const { API_PREFIX, ENDPOINTS, MESSAGES } = require('./constants');
const routes = require('./routes');
const limiter = require('./middlewares/rateLimiter');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: config.clientUrl }));
app.use(compression());
if (config.env === 'development') app.use(morgan('dev'));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use('/uploads', express.static('uploads'));
app.use(limiter.general);
app.use(API_PREFIX, routes);

// GET http://localhost:5000/api/v1/health
// Purpose: Check that the API process is responsive. Access: Public; no route-specific middleware.
// Request: No parameters or body. Success (200): { "status": "ok" }
app.get(`${API_PREFIX}${ENDPOINTS.HEALTH}`, (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// GET http://localhost:5000/
// Purpose: Confirm the service root is responding. Access: Public; no route-specific middleware.
// Request: No parameters or body. Success (200): { "success": true, "message": "..." }
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: MESSAGES.API_RUNNING,
  });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
