import { getLocale, getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { PageTop } from '@/features/admin/components/page-top';
import { QuickAdd } from '@/features/admin/components/quick-add';
import { RunningDeals } from '@/features/admin/components/running-deals';
import { ListSkeleton } from '@/features/catalog/components/list-skeleton';
import { cairoDay } from '@/features/catalog/daily';
import { text } from '@/features/catalog/rules';
import type { Locale } from '@/features/catalog/types';
import { isReady } from '@/features/deals/rules';
import { loadDeals } from '@/features/deals/source';
import { adminHref } from '@/lib/admin-path';
import { dayLabel } from '@/lib/days';
import { formatPrice } from '@/lib/money';
import { requireStaff } from '@/lib/session';

export default function QuickPage({ searchParams }: PageProps<'/[locale]/admin/quick'>) {
  return <Suspense fallback={<ListSkeleton />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: Pick<PageProps<'/[locale]/admin/quick'>, 'searchParams'>) {
  const staff = await requireStaff();
  const t = await getTranslations('Admin');
  const { text: shared } = await searchParams;
  const today = cairoDay(new Date());
  const locale = (await getLocale()) as Locale;
  const deals = await loadDeals();
  const listed = deals.map(({ pricePiastres, contents, lastDay }) => ({ pricePiastres, contents, lastDay }));
  const running = deals.filter(isReady).filter((deal) => today <= deal.lastDay).map((deal) => ({
    id: deal.id, name: text(deal.name, locale), hidden: deal.hidden ?? false,
    detail: `${formatPrice(deal.pricePiastres, locale)} · ${t('quick.until', { date: dayLabel(deal.lastDay, locale) })}`,
  }));

  return (
    <>
      <PageTop title={t('quick.title')} text={t('quick.text')}
        back={{ href: adminHref(staff.role === 'manager' ? '/offers' : '/more'), label: t('back') }} />
      <QuickAdd shared={typeof shared === 'string' ? shared.slice(0, 4000) : ''} today={today} listed={listed} />
      <RunningDeals deals={running} />
    </>
  );
}
