/** Another project on this computer may use 3100: `E2E_PORT=3200 npm run test:e2e`. */
/** A made-up word, so the tests prove the dashboard works away from /admin. */
export const ADMIN = '/test-door';

export const PORT = Number(process.env.E2E_PORT || 3100);

/** Written by server.ts with new passwords on every run. Ignored by git. */
export const RUN_FILE = 'e2e/.auth/run.json';

type Account = { phone: string; password: string };
export type Run = { owner: Account; manager: Account };
