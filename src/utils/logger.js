/**
 * Logger utility — structured logging with levels and guild context.
 */
class Logger {
  constructor(module = 'Core') {
    this.module = module;
  }

  _timestamp() {
    return new Date().toISOString();
  }

  _format(level, message) {
    return `[${this._timestamp()}] [${level}] [${this.module}] ${message}`;
  }

  info(message) {
    console.log(this._format('INFO', message));
  }

  warn(message) {
    console.warn(this._format('WARN', message));
  }

  error(message, error = null) {
    console.error(this._format('ERROR', message));
    if (error) console.error(error);
  }

  debug(message) {
    if (process.env.NODE_ENV === 'development') {
      console.debug(this._format('DEBUG', message));
    }
  }

  success(message) {
    console.log(this._format('SUCCESS', message));
  }
}

module.exports = Logger;
