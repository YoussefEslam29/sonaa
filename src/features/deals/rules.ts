import { normalize } from '@/features/catalog/rules';
import { addDays } from '@/lib/days';
import { parsePounds, westernDigits } from '@/lib/input';
import type { Deal, ReadyDeal } from './types';

/** A deal without its contents or last day waits, so a client never sees half an offer. Without a photo her stamp shows. */
export function isReady(deal: Deal): deal is ReadyDeal {
  return Boolean(deal.contents && deal.lastDay);
}

/** Days are text like 2026-12-31, so comparing the text compares the dates. */
export function isRunning(deal: ReadyDeal, today: string): boolean {
  return !deal.hidden && (!deal.firstDay || deal.firstDay <= today) && today <= deal.lastDay;
}

export function runningDeals(deals: Deal[], today: string): ReadyDeal[] {
  return deals.filter(isReady).filter((deal) => isRunning(deal, today));
}

export type DealState = 'hidden' | 'waiting' | 'soon' | 'running' | 'ended';

/** For the dashboard: what an offer is doing today. */
export function dealState(deal: Deal, today: string): DealState {
  if (deal.hidden) return 'hidden';
  if (!isReady(deal)) return 'waiting';
  if (today > deal.lastDay) return 'ended';
  return isRunning(deal, today) ? 'running' : 'soon';
}

/** The coming Thursday, when the week's offers end. Said on a Thursday, it means the next one. */
export function defaultLastDay(today: string): string {
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  return addDays(today, (4 - weekday + 7) % 7 || 7);
}

const plain = (value: string) => normalize(westernDigits(value)).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export type Listed = Pick<Deal, 'pricePiastres' | 'contents' | 'lastDay'>;

/** Whether an offer that has not ended has this price and these contents. A warning, never a refusal. */
export function alreadyThere(listed: Listed[], price: string, contents: string, today: string): boolean {
  const piastres = parsePounds(price);
  const wanted = plain(contents);
  if (!piastres || !wanted) return false;
  return listed.some((deal) => deal.pricePiastres === piastres && (!deal.lastDay || today <= deal.lastDay)
    && plain(deal.contents?.ar ?? '') === wanted);
}
