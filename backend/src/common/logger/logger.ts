import pino, { type Logger as PinoLogger } from 'pino';

type LogContext = Record<string, unknown>;

export class Logger {
  private static readonly logger: PinoLogger = pino({
    level: process.env.LOG_LEVEL ?? 'info',
    timestamp: pino.stdTimeFunctions.isoTime,
    serializers: {
      err: pino.stdSerializers.err,
    },
  });

  static trace(message: string, context?: LogContext): void {
    Logger.write('trace', message, context);
  }

  static debug(message: string, context?: LogContext): void {
    Logger.write('debug', message, context);
  }

  static info(message: string, context?: LogContext): void {
    Logger.write('info', message, context);
  }

  static warn(message: string, context?: LogContext): void {
    Logger.write('warn', message, context);
  }

  static error(message: string, context?: LogContext): void;
  static error(error: unknown, message: string, context?: LogContext): void;
  static error(
    errorOrMessage: unknown,
    messageOrContext?: string | LogContext,
    context: LogContext = {},
  ): void {
    if (typeof errorOrMessage === 'string') {
      Logger.write('error', errorOrMessage, messageOrContext as LogContext);
      return;
    }

    const message =
      typeof messageOrContext === 'string'
        ? messageOrContext
        : 'An unexpected error occurred';

    Logger.logger.error(
      {
        ...context,
        err: errorOrMessage,
      },
      message,
    );
  }

  static fatal(message: string, context?: LogContext): void {
    Logger.write('fatal', message, context);
  }

  static child(bindings: LogContext): PinoLogger {
    return Logger.logger.child(bindings);
  }

  static setLevel(level: string): void {
    Logger.logger.level = level;
  }

  private static write(
    level: 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal',
    message: string,
    context?: LogContext,
  ): void {
    if (context) {
      Logger.logger[level](context, message);
      return;
    }

    Logger.logger[level](message);
  }
}
