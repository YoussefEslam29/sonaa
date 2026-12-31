import { adminHref } from '@/lib/admin-path';
import { getStaff } from '@/lib/session';

/**
 * Where an Android phone sends shared text. The manifest is public, so it names this address and not the dashboard's.
 * A stranger gets "not found" and learns nothing.
 */
export async function GET(request: Request) {
  if (!(await getStaff())) return new Response('Not found', { status: 404 });
  const shared = new URL(request.url).searchParams.get('text')?.slice(0, 4000);
  const query = shared ? `?text=${encodeURIComponent(shared)}` : '';
  return new Response(null, { status: 303, headers: { Location: `${adminHref('/quick')}${query}` } });
}
