// The dashboard's address is a private setting, ADMIN_PATH, so the word is never in the code.
// Read on the server only. Never give it a NEXT_PUBLIC_ name: that would put it in every visitor's download.
type Env = Record<string, string | undefined>;

const TAKEN = ['admin', 'api', 'about', 'cart', 'deals', 'menu', 'occasions', 'photos'];

export function adminSlug(env: Env = process.env): string {
  const word = env.ADMIN_PATH;
  if (!word) return 'admin';
  if (!/^[a-z0-9-]{6,40}$/.test(word) || TAKEN.includes(word)) {
    throw new Error('ADMIN_PATH needs 6 to 40 small letters, numbers or dashes, and may not be the name of a page.');
  }
  return word;
}

export const adminHref = (rest = '', env: Env = process.env) => `/${adminSlug(env)}${rest}`;

/** %61dmin opens the same page as admin, so it must be read the same way here. */
function plain(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

/** The page that really answers this address, or null when the address is used as it is. */
export function hiddenRoute(pathname: string, env: Env = process.env): string | null {
  const slug = adminSlug(env);
  if (slug === 'admin') return null;

  const parts = pathname.split('/').filter(Boolean).map(plain);
  const locale = parts[0] === 'ar' || parts[0] === 'en' ? parts.shift()! : 'ar';
  const [first = '', ...rest] = parts;
  if (first === slug) return ['', locale, 'admin', ...rest].join('/');
  // No page has this name, so it gets the ordinary "not found" page.
  return first.toLowerCase() === 'admin' ? `/${locale}/_missing` : null;
}
