'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { AreaBox, TextBox } from '@/components/site/form';
import { Button } from '@/components/ui/button';
import { readPost } from '@/features/deals/read-post';
import { alreadyThere, defaultLastDay, type Listed } from '@/features/deals/rules';
import { publishDeals, type QuickCard } from '../quick-actions';
import type { FieldError } from '../schemas';
import { PhotoPicker } from './photo-picker';
import { useAction } from './use-action';

const MOST = 12;
const empty = { name: '', contents: '', price: '', oldPrice: '', image: '', poster: '' };
type Card = { key: number; values: QuickCard };

export function QuickAdd({ shared, today, listed }: { shared: string; today: string; listed: Listed[] }) {
  const t = useTranslations('Admin.quick');
  const admin = useTranslations('Admin');
  const offer = useTranslations('Admin.offer');
  const problems = useTranslations('Admin.fields');
  const { busy, run, notice } = useAction();
  const [post, setPost] = useState(shared);
  const [from, setFrom] = useState(shared);
  const [cards, setCards] = useState<Card[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [nothing, setNothing] = useState(false);
  const [changed, setChanged] = useState(false);
  const [asking, setAsking] = useState(false);
  const [fields, setFields] = useState<Record<string, FieldError>>({});
  const [uploads, setUploads] = useState(0);
  const nextKey = useRef(0);
  const list = useRef<HTMLDivElement>(null);

  // Text shared while the screen was already open goes into the box.
  if (from !== shared) {
    setFrom(shared);
    if (shared) setPost(shared);
  }

  // Takes the person to the first box that needs fixing.
  useEffect(() => {
    if (Object.keys(fields).length > 0) list.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [fields]);

  const newCard = (values: Partial<QuickCard> = {}): Card =>
    ({ key: nextKey.current++, values: { ...empty, lastDay: defaultLastDay(today), ...values } });

  function read() {
    const found = readPost(post);
    setCards(found.drafts.map(newCard));
    setSkipped(found.skipped);
    setNothing(found.drafts.length === 0);
    setFields({});
    setChanged(false);
    setAsking(false);
  }

  function addBlank() {
    const card = newCard();
    setCards((now) => [...now, card]);
    setNothing(false);
  }

  function change(key: number, values: Partial<QuickCard>) {
    setCards((now) => now.map((card) => (card.key === key ? { key, values: { ...card.values, ...values } } : card)));
    setChanged(true);
  }

  function remove(key: number) {
    setCards((now) => now.filter((card) => card.key !== key));
    setFields({}); // the numbers of the cards after it have moved
    setChanged(true);
  }

  function publish() {
    run(() => publishDeals(cards.map((card) => card.values)), {
      done: (result) => {
        setFields(result.fields ?? {});
        if (!result.success) return;
        setCards([]);
        setSkipped([]);
        setPost('');
        setChanged(false);
      },
    });
  }

  const busyPhoto = (on: boolean) => setUploads((now) => now + (on ? 1 : -1));

  return (
    <div ref={list} className="space-y-5">
      <AreaBox label={t('post')} hint={t('postHint')} value={post} rows={8} dir="rtl" onChange={(event) => setPost(event.target.value)} />
      <div className="flex gap-2">
        <Button type="button" disabled={!post.trim()} className="min-h-12 flex-1 text-base"
          onClick={() => (changed && cards.length > 0 ? setAsking(true) : read())}>{t('read')}</Button>
        <Button type="button" variant="outline" className="min-h-12" onClick={addBlank}>{t('blank')}</Button>
      </div>

      {asking && (
        <div className="space-y-2 rounded-2xl border border-destructive p-4 text-center">
          <p className="font-medium">{t('replace')}</p>
          <div className="flex gap-2">
            <Button type="button" variant="destructive" className="min-h-11 flex-1" onClick={read}>{t('replaceYes')}</Button>
            <Button type="button" variant="outline" className="min-h-11 flex-1" onClick={() => setAsking(false)}>{admin('no')}</Button>
          </div>
        </div>
      )}

      {nothing && <p role="alert" className="rounded-2xl bg-accent p-3 font-medium">{t('none')}</p>}

      {cards.map(({ key, values }, place) => {
        const error = (name: keyof QuickCard) => {
          const found = fields[`${place}.${name}`];
          return found && problems(found);
        };
        return (
          <fieldset key={key} className="space-y-4 rounded-2xl border p-4">
            <legend className="px-1 font-heading text-lg font-bold">{t('card', { number: place + 1 })}</legend>
            {alreadyThere(listed, values.price, values.contents, today) && (
              <p className="rounded-xl bg-accent p-3 text-sm font-medium">{t('already')}</p>
            )}
            <TextBox label={offer('name')} value={values.name} error={error('name')} maxLength={80} dir="rtl"
              onChange={(event) => change(key, { name: event.target.value })} />
            <AreaBox label={offer('contents')} value={values.contents} dir="rtl"
              error={values.contents.length > 300 ? t('tooLong') : error('contents')}
              onChange={(event) => change(key, { contents: event.target.value })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextBox label={offer('price')} value={values.price} error={error('price')} inputMode="decimal" dir="ltr" maxLength={20}
                onChange={(event) => change(key, { price: event.target.value })} />
              <TextBox label={offer('oldPrice')} value={values.oldPrice} error={error('oldPrice')} inputMode="decimal" dir="ltr" maxLength={20}
                onChange={(event) => change(key, { oldPrice: event.target.value })} />
              <TextBox label={offer('lastDay')} type="date" value={values.lastDay} error={error('lastDay')}
                onChange={(event) => change(key, { lastDay: event.target.value })} />
            </div>
            <PhotoPicker label={offer('image')} images={values.image ? [values.image] : []} error={error('image')} onBusy={busyPhoto}
              onAdd={(image) => change(key, { image })} onRemove={() => change(key, { image: '' })} />
            <PhotoPicker label={offer('poster')} images={values.poster ? [values.poster] : []} error={error('poster')} onBusy={busyPhoto}
              onAdd={(poster) => change(key, { poster })} onRemove={() => change(key, { poster: '' })} />
            <Button type="button" variant="outline" className="min-h-11 w-full" onClick={() => remove(key)}>
              {t('remove', { number: place + 1 })}
            </Button>
          </fieldset>
        );
      })}

      {skipped.length > 0 && (
        <div className="space-y-1 text-sm text-muted-foreground">
          <p className="font-medium">{t('skipped')}</p>
          <ul>{skipped.map((part, index) => <li key={index} dir="auto" className="whitespace-pre-line">{part}</li>)}</ul>
        </div>
      )}

      {cards.length > MOST && <p role="alert" className="font-medium text-destructive">{t('tooMany')}</p>}
      {cards.length > 0 && (
        <Button type="button" disabled={busy || uploads > 0 || cards.length > MOST} onClick={publish} className="min-h-12 w-full text-base">
          {busy ? t('publishing') : t('publish')}
        </Button>
      )}
      {notice}
    </div>
  );
}
