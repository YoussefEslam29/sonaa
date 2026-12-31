'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { setDealHidden } from '../quick-actions';
import { useAction } from './use-action';

export type Running = { id: string; name: string; detail: string; hidden: boolean };

/** The offers that have not ended, each with one button to take it off the site or put it back. */
export function RunningDeals({ deals }: { deals: Running[] }) {
  const t = useTranslations('Admin.quick');
  const { busy, run, notice } = useAction();

  return (
    <section className="mt-8 space-y-2">
      <h2 className="font-heading text-xl font-bold text-primary">{t('running')}</h2>
      {deals.length === 0 && <p className="text-muted-foreground">{t('noRunning')}</p>}
      <ul>
        {deals.map(({ id, name, detail, hidden }) => (
          <li key={id} className="flex items-center gap-3 border-b py-2 last:border-b-0">
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{name}</span>
              <span className="block text-sm text-muted-foreground">{hidden ? `${detail} · ${t('stopped')}` : detail}</span>
            </span>
            <Button type="button" variant="outline" disabled={busy} className="min-h-11 shrink-0"
              aria-label={t(hidden ? 'restoreName' : 'stopName', { name })}
              onClick={() => run(() => setDealHidden(id, !hidden))}>
              {t(hidden ? 'restore' : 'stop')}
            </Button>
          </li>
        ))}
      </ul>
      {notice}
    </section>
  );
}
