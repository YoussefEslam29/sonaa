import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';
import { hiddenRoute } from './lib/admin-path';

const languages = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const route = hiddenRoute(request.nextUrl.pathname);
  // A name with a dot is a file. It needs no language.
  if (!route) return request.nextUrl.pathname.includes('.') ? NextResponse.next() : languages(request);
  const url = request.nextUrl.clone();
  url.pathname = route;
  return NextResponse.rewrite(url);
}

// Dots are not left out here: a dashboard address with one in it must not go round the rule above.
export const config = { matcher: '/((?!api|_next|_vercel).*)' };
