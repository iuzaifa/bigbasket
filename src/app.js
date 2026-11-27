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
app.use(limiter.general);
app.use(API_PREFIX, routes);

app.get(`${API_PREFIX}${ENDPOINTS.HEALTH}`, (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: MESSAGES.API_RUNNING,
  });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
