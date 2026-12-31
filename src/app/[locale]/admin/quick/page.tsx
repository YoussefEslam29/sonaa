import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { PageTop } from '@/features/admin/components/page-top';
import { QuickAdd } from '@/features/admin/components/quick-add';
import { ListSkeleton } from '@/features/catalog/components/list-skeleton';
import { cairoDay } from '@/features/catalog/daily';
import { loadDeals } from '@/features/deals/source';
import { adminHref } from '@/lib/admin-path';
import { requireStaff } from '@/lib/session';

export default function QuickPage({ searchParams }: PageProps<'/[locale]/admin/quick'>) {
  return <Suspense fallback={<ListSkeleton />}><Content searchParams={searchParams} /></Suspense>;
}

async function Content({ searchParams }: Pick<PageProps<'/[locale]/admin/quick'>, 'searchParams'>) {
  const staff = await requireStaff();
  const t = await getTranslations('Admin');
  const { text: shared } = await searchParams;
  const today = cairoDay(new Date());
  const listed = (await loadDeals()).map(({ pricePiastres, contents, lastDay }) => ({ pricePiastres, contents, lastDay }));

  return (
    <>
      <PageTop title={t('quick.title')} text={t('quick.text')}
        back={{ href: adminHref(staff.role === 'manager' ? '/offers' : '/more'), label: t('back') }} />
      <QuickAdd shared={typeof shared === 'string' ? shared.slice(0, 4000) : ''} today={today} listed={listed} />
    </>
  );
}
