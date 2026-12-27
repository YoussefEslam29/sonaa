'use client';

import { useAdminHref } from './admin-path';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

const tabs = [
  ['home', ''], ['products', 'products'], ['categories', 'categories'],
  ['offers', 'offers'], ['reviews', 'reviews'], ['settings', 'settings'],
] as const;

export function ManagerTabs() {
  const t = useTranslations('Admin.tabs');
  const admin = useAdminHref();
  // The part after the first. The server sees /admin where the phone sees the private word.
  const open = usePathname().split('/')[2] ?? '';

  return (
    <nav aria-label={t('label')} className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-4 pb-2">
      {tabs.map(([name, section]) => {
        const current = open === section;
        return (
          <Link key={name} href={admin(section && `/${section}`)} aria-current={current ? 'page' : undefined}
            className={cn('flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-medium',
              current ? 'bg-primary text-primary-foreground [scroll-initial-target:nearest]' : 'hover:bg-accent')}>
            {t(name)}
          </Link>
        );
      })}
    </nav>
  );
}

/** A page cannot renew the sign-in cookie, only this address can. So a phone that is used stays signed in. */
export function KeepSignedIn() {
  useEffect(() => { fetch('/api/auth/get-session').catch(() => {}); }, []);
  return null;
}

export function SignOutButton() {
  const t = useTranslations('Admin');
  const router = useRouter();
  const admin = useAdminHref();

  async function signOut() {
    await fetch('/api/auth/sign-out', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => {});
    router.replace(admin());
    router.refresh();
  }

  return <button type="button" onClick={signOut} className="min-h-11 px-3 text-sm underline underline-offset-4">{t('signOut')}</button>;
}
