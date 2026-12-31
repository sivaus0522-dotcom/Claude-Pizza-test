export const CREDENTIALS = {
  username: process.env.TEST_USER ?? 'user',
  password: process.env.TEST_PASS ?? 'pass',
};

export const TOKEN_KEY = 'auth_token';

let counter = 0;
/** Unique customer name per call, safe for parallel workers. */
export function uniqueName(prefix = 'test'): string {
  return `${prefix}-${Date.now()}-${process.pid}-${counter++}`;
}
