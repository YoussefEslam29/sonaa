// Turns a post with several offers into one draft for each. Plain rules: the person checks every card before it is published.
import { westernDigits } from '@/lib/input';

export type Draft = { name: string; contents: string; price: string; oldPrice: string };
export type ReadPost = { drafts: Draft[]; skipped: string[] };

const NUMBER = String.raw`\d+(?:[.,٫٬]\d+)*`;
const CURRENCY = String.raw`(?:ج\s?\.\s?م\.?|جني[هة]ا?|ج)(?!\p{L})`;
// «ب ١٤٥٠ ج», «ب1450», «1450 ج». A number that is only a weight or a count has neither.
const PRICE = new RegExp(String.raw`(?<!\p{L})ب[ـ ]*(${NUMBER})(?:\s*${CURRENCY})?|(${NUMBER})\s*${CURRENCY}`, 'gu');
const OLD_PRICE = new RegExp(String.raw`(?<!\p{L})بدل[اً]*(?:\s+من)?\s*(${NUMBER})(?:\s*${CURRENCY})?`, 'u');
const GIFT = /^(.*?)\s*(?<!\p{L})عليهم\s+(.+?)\s+هدي[ةه](?!\p{L})/u;

const EMOJI = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200D\uFE0F]/gu;
const EDGES = /^[\s،,.\-–—:]+|[\s،,.\-–—:(]+$/g;

/** Runs of dots and line breaks become «، ». Emojis and WhatsApp's bold marks go. Her spelling stays. */
function tidy(value: string): string {
  return value.replace(EMOJI, '').replace(/[*_~]/g, '').trim()
    .replace(/\s*(?:\.{2,}|…|\n)[\s.…]*/g, '، ')
    .replace(/(?:\s*،)+\s*/g, '، ')
    .replace(/\s+/g, ' ')
    .replace(EDGES, '');
}

const cut = (value: string, start: number, length: number) => `${value.slice(0, start)} ${value.slice(start + length)}`;
const short = (value: string) => value.slice(0, 80).replace(EDGES, '');
const noKilo = (item: string) => item.replace(/^(?:و\s*)?كيلو\s+/u, '').replace(EDGES, '');

function nameOf(contents: string, beforePrice: string): string {
  const gift = contents.match(GIFT);
  const items = gift ? gift[1].split('، ').map(noKilo).filter(Boolean).slice(0, 2) : [];
  if (gift && items.length > 0) return short(`${items.join(' و')} + ${noKilo(gift[2])} هدية`);
  return short((beforePrice || contents).split('(')[0]);
}

function readBlock(block: string): Draft | null {
  let rest = block;
  let oldPrice = '';
  // Arabic digits and western ones take one place each, so a position found in one copy is right in the other.
  const old = westernDigits(rest).match(OLD_PRICE);
  if (old) {
    oldPrice = old[1];
    rest = cut(rest, old.index!, old[0].length);
  }

  const price = [...westernDigits(rest).matchAll(PRICE)].at(-1);
  if (!price) return null;

  const contents = tidy(cut(rest, price.index, price[0].length));
  return { name: nameOf(contents, tidy(rest.slice(0, price.index))), contents, price: price[1] ?? price[2], oldPrice };
}

/** One offer for each block of text, blocks being separated by empty lines. A block without a price is handed back. */
export function readPost(post: string): ReadPost {
  const drafts: Draft[] = [];
  const skipped: string[] = [];
  for (const block of post.replace(/\r/g, '').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean)) {
    const draft = readBlock(block);
    if (draft) drafts.push(draft);
    else skipped.push(block);
  }
  return { drafts, skipped };
}
