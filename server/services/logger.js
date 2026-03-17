const { createLogger, format, transports } = require('winston');
const path = require('path');
const config = require('../config.json');

const logger = createLogger({
  level: 'info',
  format: format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.printf(({ timestamp, level, message }) => {
      return `[${timestamp}] [${level.toUpperCase()}] ${message}`;
    })
  ),
  transports: [
    new transports.File({ filename: path.resolve(__dirname, '..', config.logPath) }),
    new transports.Console()
  ]
});

module.exports = logger;
