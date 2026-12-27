'use client';

import { useContext } from 'react';
import { AdminPath } from '@/features/admin/components/admin-path';
import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';

export function LanguageButton() {
  const locale = useLocale();
  const shown = usePathname();
  // On the dashboard the server sees /admin where the phone sees the private word, so both are given the word.
  const admin = useContext(AdminPath);
  const pathname = admin ? shown.replace(/^\/admin(?=\/|$)/, admin) : shown;
  const t = useTranslations('Nav');
  const other = locale === 'ar' ? 'en' : 'ar';
  const short = other === 'en' ? 'EN' : 'ع';

  return (
    <Link href={pathname} locale={other} lang={other} aria-label={`${short} (${t('language')})`} // starts with what is on the button, for people who say it out loud
      className="flex min-h-11 min-w-11 items-center justify-center rounded-full border transition-colors hover:bg-accent text-sm font-bold">
      {short}
    </Link>
  );
}
