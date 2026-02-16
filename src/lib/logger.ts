export class Logger {
  private static instance: Logger;
  private enabled: boolean = false;
  private prefix: string = 'SNEAKY_UNSUBSCRIBE:';

  private constructor() {}

  public static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public log(message: string, ...args: any[]): void {
    if (!this.enabled) return;
    // eslint-disable-next-line no-console
    console.log(
      `%c${this.prefix} ${message}`,
      'color: #ea4335; font-weight: bold;',
      ...args,
    );
  }

  public warn(message: string, ...args: any[]): void {
    if (!this.enabled) return;
    // eslint-disable-next-line no-console
    console.warn(
      `%c${this.prefix} ${message}`,
      'color: #ea4335; font-weight: bold;',
      ...args,
    );
  }

  public error(message: string, ...args: any[]): void {
    // Errors might be important enough to always show?
    // User requested "log on off should be in advanced setting", implying all logs.
    // But usually errors are critical. I'll respect the global switch for consistency
    // but maybe force errors if they are critical?
    // For now, adhering strictly to "disabled by default".
    if (!this.enabled) return;
    // eslint-disable-next-line no-console
    console.error(
      `%c${this.prefix} ${message}`,
      'color: #ea4335; font-weight: bold;',
      ...args,
    );
  }
}

export const logger = Logger.getInstance();
