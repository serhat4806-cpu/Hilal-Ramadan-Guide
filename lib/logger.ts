export function logError(context: string, error: unknown): void {
  if (__DEV__) {
    console.warn(`[${context}]`, error);
  }
}

export function logDebug(context: string, ...args: unknown[]): void {
  if (__DEV__) {
    console.log(`[${context}]`, ...args);
  }
}
