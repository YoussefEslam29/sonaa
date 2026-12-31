import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { deals } from './data';
import { alreadyThere, dealState, defaultLastDay, isReady, runningDeals } from './rules';
import type { Deal } from './types';

const ready: Deal = {
  id: 'bars', name: { ar: 'شوكولاتة' }, pricePiastres: 30000,
  contents: { ar: '10 قطع' }, image: '/bars.jpg', lastDay: '2026-12-31',
};

describe('runningDeals', () => {
  it('shows a deal through its last day and not after', () => {
    expect(runningDeals([ready], '2026-12-31')).toHaveLength(1);
    expect(runningDeals([ready], '2027-01-01')).toHaveLength(0);
  });

  it('shows a deal from its first day, if it has one', () => {
    const later = { ...ready, firstDay: '2026-12-20' };
    expect(runningDeals([later], '2026-12-19')).toHaveLength(0);
    expect(runningDeals([later], '2026-12-20')).toHaveLength(1);
  });

  it('leaves out a hidden deal', () => {
    expect(runningDeals([{ ...ready, hidden: true }], '2026-12-31')).toHaveLength(0);
  });

  it('keeps a deal waiting while anything the client needs is missing', () => {
    for (const missing of ['contents', 'lastDay'] as const) {
      expect(isReady({ ...ready, [missing]: undefined }), missing).toBe(false);
    }
  });

  it('shows a deal that has no photo yet, because her stamp stands in for it', () => {
    expect(runningDeals([{ ...ready, image: undefined }], '2026-12-31')).toHaveLength(1);
  });
});

describe('dealState', () => {
  it('tells you at a glance what each offer is doing', () => {
    const state = (deal: Partial<Deal>, today = '2026-12-25') => dealState({ ...ready, ...deal }, today);
    expect(state({})).toBe('running');
    expect(state({ hidden: true })).toBe('hidden');
    expect(state({ contents: undefined })).toBe('waiting');
    expect(state({ firstDay: '2026-12-26' })).toBe('soon');
    expect(state({}, '2027-01-01')).toBe('ended');
  });
});

describe('her deals', () => {
  it('have sensible prices, dates and pictures', () => {
    expect(new Set(deals.map((deal) => deal.id)).size).toBe(deals.length);
    for (const deal of deals) {
      expect(Number.isInteger(deal.pricePiastres) && deal.pricePiastres >= 1000, deal.id).toBe(true);
      if (deal.oldPricePiastres) expect(deal.oldPricePiastres, deal.id).toBeGreaterThan(deal.pricePiastres);
      if (deal.lastDay) expect(deal.lastDay, deal.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const src of [deal.image, deal.poster]) if (src) expect(existsSync(`public${src}`), src).toBe(true);
    }
  });
});

describe('defaultLastDay', () => {
  it('is the coming Thursday, and on a Thursday the next one', () => {
    const week: [string, string][] = [
      ['2026-12-28', '2026-12-31'], ['2026-12-29', '2026-12-31'], ['2026-12-30', '2026-12-31'], ['2026-12-31', '2027-01-07'],
      ['2027-01-01', '2027-01-07'], ['2027-01-02', '2027-01-07'], ['2027-01-03', '2027-01-07'],
    ];
    for (const [today, thursday] of week) expect(defaultLastDay(today), today).toBe(thursday);
  });
});

describe('alreadyThere', () => {
  const listed = [{ pricePiastres: 40000, contents: { ar: '4 كيلو محشى كرنب' }, lastDay: '2026-12-31' }];

  it('sees the same offer written a little differently', () => {
    expect(alreadyThere(listed, '٤٠٠', '٤ كيلو محشي، كرنب', '2026-12-29')).toBe(true);
  });

  it('ignores another price, other contents and an offer that has ended', () => {
    expect(alreadyThere(listed, '450', '4 كيلو محشى كرنب', '2026-12-29')).toBe(false);
    expect(alreadyThere(listed, '400', '4 كيلو محشى مشكل', '2026-12-29')).toBe(false);
    expect(alreadyThere(listed, '400', '4 كيلو محشى كرنب', '2027-01-01')).toBe(false);
  });
});
