# Quick Add for Deals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dashboard screen that turns her post into several deals at once, lets either person stop a deal, and accepts text shared from an Android phone.

**Architecture:** A plain function reads the post into drafts on the phone; nothing is saved until the person presses «انشر». A Server Action validates all cards with the existing offer rules and inserts them in one transaction into the same `offers` collection, so the home slider, deal page and offers form need no change. A small public route receives shared text and forwards only a signed-in person to the screen.

**Tech Stack:** Next.js 16.5 with Cache Components, Mongoose 9.13, Zod 4.6, next-intl 4, Vitest, Playwright.

**Spec:** [quick-add-design.md](quick-add-design.md)

## Global Constraints

- Work on a branch: `git switch -c quick-add`. Commit at the end of each task. Do not push, merge or deploy until the user says so (a push to `main` deploys the live site).
- Read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code.
- The dashboard's address is private. Link with `adminHref()` / `useAdminHref()`. Never write the real word anywhere. Tests use `ADMIN` from `e2e/run.ts`.
- Never open or print `.env.local`.
- Visible words go in `src/messages/ar.json` and `en.json`. Arabic is warm, simple Egyptian; no letter spacing.
- Only start and end classes (`ms-`, `me-`, `start-`, `end-`). Tap targets at least 44 px (`min-h-11`).
- Changes go through Server Actions that return `{ success, message, data }` and run inside `staffAction(role, …)`.
- Money is whole piastres. Days are text like `2026-12-31`, Cairo time.
- At most 12 cards at a time. Contents at most 300 letters, names at most 80.
- No AI and no outside service reads the post.

## Files

| File | Job |
|---|---|
| `src/features/deals/post.fixture.ts` (new) | Her post of 27 December, for both kinds of test |
| `src/features/deals/read-post.ts` (new) | Post text → drafts and skipped text |
| `src/features/deals/rules.ts` | Plus `defaultLastDay()` and `alreadyThere()` |
| `src/features/admin/schemas.ts` | Plus `quickInput` |
| `src/features/admin/quick-actions.ts` (new) | `publishDeals()`, `setDealHidden()` |
| `src/features/admin/components/quick-add.tsx` (new) | The box and the cards |
| `src/features/admin/components/running-deals.tsx` (new) | The list with «أوقف» and «رجّعه» |
| `src/app/[locale]/admin/quick/page.tsx` (new) | The page |
| `src/app/api/share/route.ts`, `src/app/manifest.ts` (new) | Sharing from the phone |
| `scripts/app-icons.ts` (new), `public/icons/` | Icons from her stamp |

---

### Task 1: Read a post

**Files:**
- Create: `src/features/deals/post.fixture.ts`, `src/features/deals/read-post.ts`
- Test: `src/features/deals/read-post.test.ts`

**Interfaces:**
- Consumes: `westernDigits(value: string): string` from `@/lib/input`.
- Produces: `readPost(post: string): { drafts: Draft[]; skipped: string[] }`, `type Draft = { name: string; contents: string; price: string; oldPrice: string }`, and `HER_POST: string`, `HER_NAMES: string[]` from the fixture.

- [ ] **Step 1: Make the branch and the fixture**

```powershell
git switch -c quick-add
```

`src/features/deals/post.fixture.ts`:

```ts
// Her post of 27 December 2026, as she wrote it. The tests read it.
export const HER_POST = [
  'هنكتب تفريزات الاسبوع دة بعروض قوية جدا وخصومات 👌👌☺️💥💥💥',
  'كيلو كفتة ....كيلو برجر ....كيلو شاورما فراخ....كيلو استربس عليهم كيلو وراك هدية ب ١٤٥٠ ج',
  'كيلو بانيه قلى...كيلو بانيه شوى...كيلو كفتة فراخ....كيلو شاورما فراخ عليهم فرخة هدية ب ١٢٥٠ ج',
  'كيلو كفتة رز...كيلو برجر.....كيلو كفتة ....كيلو بانيه قلى..عليهم كيلو عصاج هدية ب ١٤٥٠',
  'كيلو خلطة حواوشى....كيلو شيش طاووق....كيلو شاورما فراخ....فرخة متبلة للشوى...عليهم كيلو وراك هدية ب ١٢٥٠ ج',
  'كيلو عصاج.....كيلو وراك متبلة ....كيلو كفتة رز...  كيلو كفتة ... كيلو برجر عليهم كيلو بانيه قلى هدية ب ١٢٥٠ ج',
  'كيلو كفتة لحمة بانيه ....كيلو شيش طاووق....كيلو شاورما فراخ....كيلو استربس ...عليهم فرخة هدية ب ١٣٥٠ ج',
].join('\n\n');

/** The six names the rules give those offers, in the order of the post. */
export const HER_NAMES = [
  'كفتة وبرجر + وراك هدية',
  'بانيه قلى وبانيه شوى + فرخة هدية',
  'كفتة رز وبرجر + عصاج هدية',
  'خلطة حواوشى وشيش طاووق + وراك هدية',
  'عصاج ووراك متبلة + بانيه قلى هدية',
  'كفتة لحمة بانيه وشيش طاووق + فرخة هدية',
];
```

- [ ] **Step 2: Write the failing test**

`src/features/deals/read-post.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { HER_NAMES, HER_POST } from './post.fixture';
import { readPost } from './read-post';

describe('readPost', () => {
  it('reads her six offers and leaves the intro line out', () => {
    const { drafts, skipped } = readPost(HER_POST);
    expect(drafts.map((draft) => draft.price)).toEqual(['1450', '1250', '1450', '1250', '1250', '1350']);
    expect(drafts.map((draft) => draft.name)).toEqual(HER_NAMES);
    expect(drafts[0].contents).toBe('كيلو كفتة، كيلو برجر، كيلو شاورما فراخ، كيلو استربس عليهم كيلو وراك هدية');
    expect(skipped).toEqual(['هنكتب تفريزات الاسبوع دة بعروض قوية جدا وخصومات 👌👌☺️💥💥💥']);
  });

  it('does not take a weight for the price, and keeps her digits', () => {
    const { drafts } = readPost([
      'عرض المحاشى جاهز على التسويه 4 كيلو محشى مشكل ( كوسه وفلفل وبدنجان ) ب ٤٠٠ ج',
      'عرض المحاشى جاهز على التسويه ٤ كيلو محشى كرنب ب ٤٠٠ ج',
    ].join('\n\n'));
    expect(drafts.map((draft) => draft.price)).toEqual(['400', '400']);
    expect(drafts[0].name).toBe('عرض المحاشى جاهز على التسويه 4 كيلو محشى مشكل');
    expect(drafts[1].contents).toBe('عرض المحاشى جاهز على التسويه ٤ كيلو محشى كرنب');
  });

  it('knows the price before from the price now', () => {
    expect(readPost('كيلو كفتة ب ٤٠٠ ج بدل ٥٠٠ ج').drafts).toEqual([{ name: 'كيلو كفتة', contents: 'كيلو كفتة', price: '400', oldPrice: '500' }]);
  });

  it('reads a price written without «ب», and lines as separate items', () => {
    expect(readPost('*عرض العيد*\nبسبوسة\nكنافة\n300 جنيه').drafts[0]).toMatchObject({ contents: 'عرض العيد، بسبوسة، كنافة', price: '300' });
  });

  it('makes no offer out of text without a price', () => {
    for (const post of ['4 كيلو محشى', 'كيس لحمة 500 جم', '', '   \n\n  ']) expect(readPost(post).drafts, post).toEqual([]);
  });
});
```

- [ ] **Step 3: Run it to see it fail**

Run: `npx vitest run src/features/deals/read-post.test.ts`
Expected: FAIL, cannot find `./read-post`.

- [ ] **Step 4: Write `src/features/deals/read-post.ts`**

```ts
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
```

- [ ] **Step 5: Run it to see it pass**

Run: `npx vitest run src/features/deals/read-post.test.ts`
Expected: 5 passed.

- [ ] **Step 6: Commit**

```powershell
git add src/features/deals; git commit -m "Read her post into deal drafts" -m "Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>"
```

---

### Task 2: Last day and "already on the site"

**Files:**
- Modify: `src/features/deals/rules.ts`
- Test: `src/features/deals/rules.test.ts`

**Interfaces:**
- Consumes: `addDays(day, count)` from `@/lib/days`, `normalize(value)` from `@/features/catalog/rules`, `parsePounds()` and `westernDigits()` from `@/lib/input`.
- Produces: `defaultLastDay(today: string): string`, `type Listed = Pick<Deal, 'pricePiastres' | 'contents' | 'lastDay'>`, `alreadyThere(listed: Listed[], price: string, contents: string, today: string): boolean`.

- [ ] **Step 1: Write the failing tests**

In `src/features/deals/rules.test.ts`, change the import to
`import { alreadyThere, dealState, defaultLastDay, isReady, runningDeals } from './rules';` and add:

```ts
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
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/features/deals/rules.test.ts`
Expected: FAIL, `defaultLastDay is not a function`.

- [ ] **Step 3: Add to `src/features/deals/rules.ts`**

At the top:

```ts
import { normalize } from '@/features/catalog/rules';
import { addDays } from '@/lib/days';
import { parsePounds, westernDigits } from '@/lib/input';
import type { Deal, ReadyDeal } from './types';
```

At the end:

```ts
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
```

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run src/features/deals`
Expected: all pass.

- [ ] **Step 5: Commit**

```powershell
git add src/features/deals; git commit -m "Give a new deal its last day and spot repeats" -m "Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>"
```

---

### Task 3: Save the cards

**Files:**
- Modify: `src/features/admin/schemas.ts` (the `offerInput` block)
- Create: `src/features/admin/quick-actions.ts`
- Test: `src/features/admin/schemas.test.ts`

**Interfaces:**
- Consumes: `check()`, `staffAction()`, `idOf()`, `flagOf()`, `ok()`, `fail()`, `newId()`, `connectDb()`, `OfferModel`.
- Produces:
  - `quickInput` (Zod schema of 1 to 12 cards)
  - `type QuickCard = { name: string; contents: string; price: string; oldPrice: string; lastDay: string; image: string; poster: string }`
  - `publishDeals(cards: QuickCard[]): Promise<ActionResult>`; wrong boxes come back as `fields['0.price']`
  - `setDealHidden(id: string, hidden: boolean): Promise<ActionResult>`

- [ ] **Step 1: Write the failing tests**

In `src/features/admin/schemas.test.ts`, add `quickInput` to the import from `./schemas`, and add:

```ts
describe('the quick screen', () => {
  const card = { name: 'عرض', price: '١٤٥٠', contents: 'كيلو كفتة', lastDay: '2026-12-31' };

  test('takes full cards and keeps their order', () => {
    expect(check(quickInput, [card, { ...card, name: 'تاني' }])).toMatchObject({
      ok: true, value: [{ name: { ar: 'عرض' }, pricePiastres: 145000, lastDay: '2026-12-31' }, { name: { ar: 'تاني' } }],
    });
  });
  test('says which card is missing what', () => {
    expect(check(quickInput, [card, { ...card, contents: ' ', lastDay: '' }])).toEqual({
      ok: false, fields: { '1.contents': 'needed', '1.lastDay': 'needed' },
    });
  });
  test('takes from one card to twelve', () => {
    expect(check(quickInput, []).ok).toBe(false);
    expect(check(quickInput, Array(12).fill(card)).ok).toBe(true);
    expect(check(quickInput, Array(13).fill(card)).ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run src/features/admin/schemas.test.ts`
Expected: FAIL, `quickInput` is undefined.

- [ ] **Step 3: Change `offerInput` in `src/features/admin/schemas.ts`**

Replace the whole `export const offerInput = …` statement with:

```ts
const offerFields = z.object({
  name: needed(80), nameEn: optional(80), price: z.string().max(20), oldPrice: z.string().max(20).default(''),
  contents: optional(300), contentsEn: optional(300), image: optionalPhoto, poster: optionalPhoto,
  firstDay: day, lastDay: day, hidden: z.boolean().default(false),
});

function toOffer(offer: z.output<typeof offerFields>, context: z.RefinementCtx) {
  const issue = (path: string, message: FieldError) => context.addIssue({ code: 'custom', message, path: [path] });
  const price = parsePounds(offer.price);
  const oldPrice = parsePounds(offer.oldPrice);
  if (price === null) issue('price', 'needed');
  if (price === undefined) issue('price', 'badPrice');
  if (oldPrice === undefined) issue('oldPrice', 'badPrice');
  if (price && oldPrice && oldPrice <= price) issue('oldPrice', 'oldPriceLower');
  if (offer.firstDay && offer.lastDay && offer.lastDay < offer.firstDay) issue('lastDay', 'lastBeforeFirst');

  return {
    name: words(offer.name, offer.nameEn),
    pricePiastres: price ?? 0,
    oldPricePiastres: oldPrice ?? undefined,
    contents: maybeWords(offer.contents, offer.contentsEn),
    image: offer.image || undefined,
    poster: offer.poster || undefined,
    firstDay: offer.firstDay || undefined,
    lastDay: offer.lastDay || undefined,
    hidden: offer.hidden,
  };
}

export const offerInput = offerFields.transform(toOffer);

// The quick screen publishes at once, so a card may not be left waiting for its details.
export const quickInput = z.array(
  offerFields.extend({ contents: needed(300), lastDay: day.refine(Boolean, 'needed') }).transform(toOffer),
).min(1).max(12);
```

- [ ] **Step 4: Run them to see them pass**

Run: `npx vitest run src/features/admin`
Expected: all pass, the older offer tests included.

- [ ] **Step 5: Write `src/features/admin/quick-actions.ts`**

```ts
'use server';

import { updateTag } from 'next/cache';
import { connectDb } from '@/lib/db';
import { newId } from '@/lib/ids';
import { OfferModel } from '@/models/offer';
import { fail, ok, type ActionResult } from './result';
import { check, quickInput } from './schemas';
import { flagOf, idOf, staffAction } from './staff-action';

export type QuickCard = { name: string; contents: string; price: string; oldPrice: string; lastDay: string; image: string; poster: string };

/** All the cards or none of them. */
export async function publishDeals(cards: QuickCard[]): Promise<ActionResult> {
  return staffAction('owner', async () => {
    const checked = check(quickInput, cards);
    if (!checked.ok) return fail('checkForm', checked.fields);

    const { connection } = await connectDb();
    const now = Date.now();
    // Lists show the newest first, so the first offer of the post gets the latest moment.
    const documents = checked.value.map((offer, place) => ({
      _id: newId(), ...offer, createdAt: new Date(now - place), updatedAt: new Date(now - place),
    }));
    await connection.transaction((session) => OfferModel.insertMany(documents, { session, timestamps: false }));
    updateTag('offers');
    return ok('added');
  });
}

/** Takes an offer off the site, or puts it back. */
export async function setDealHidden(id: string, hidden: boolean): Promise<ActionResult> {
  return staffAction('owner', async () => {
    await connectDb();
    const { matchedCount } = await OfferModel.updateOne({ _id: idOf(id) }, { $set: { hidden: flagOf(hidden) } });
    if (matchedCount === 0) return fail('gone');
    updateTag('offers');
    return ok();
  });
}
```

- [ ] **Step 6: Check the types**

Run: `npm run typecheck`
Expected: no errors.

- [ ] **Step 7: Commit**

```powershell
git add src/features/admin; git commit -m "Save several deals at once and stop one" -m "Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>"
```

---

### Task 4: The screen

**Files:**
- Create: `src/features/admin/components/quick-add.tsx`, `src/app/[locale]/admin/quick/page.tsx`
- Modify: `src/app/[locale]/admin/offers/page.tsx`, `src/app/[locale]/admin/more/page.tsx`, `src/messages/ar.json`, `src/messages/en.json`
- Test: `e2e/staff.spec.ts`

**Interfaces:**
- Consumes: `readPost()`, `Draft`, `defaultLastDay()`, `alreadyThere()`, `Listed`, `publishDeals()`, `QuickCard`, `PhotoPicker`, `TextBox`, `AreaBox`, `useAction()`.
- Produces: `<QuickAdd shared={string} today={string} listed={Listed[]} />`; the page at `adminHref('/quick')`, open to both roles; the messages under `Admin.quick`.

- [ ] **Step 1: Write the failing browser test**

In `e2e/staff.spec.ts`, add to the imports:

```ts
import { cairoDay } from '../src/features/catalog/daily';
import { HER_NAMES, HER_POST } from '../src/features/deals/post.fixture';
import { defaultLastDay } from '../src/features/deals/rules';
```

Add `'quick'` to the list of paths in the test `every admin page leads to the sign-in page`, and `'/quick'` to the list in the accessibility test. Inside `test.describe('the manager', …)`, after `adds an offer that waits for its details, then runs`, add:

```ts
  test('pastes her post, fixes a card and publishes all of it', async ({ browser }) => {
    const page = await as(browser, 'manager');
    await page.goto(`${ADMIN}/offers`);
    await page.getByRole('link', { name: 'إضافة سريعة' }).click();
    await page.getByLabel('البوست', { exact: true }).fill(HER_POST);
    await page.getByRole('button', { name: 'اقرأ العروض' }).click();

    const cards = page.getByRole('group', { name: /^عرض \d+$/ });
    await expect(cards).toHaveCount(6);
    const first = cards.first();
    await expect(first.getByLabel('اسم العرض')).toHaveValue(HER_NAMES[0]);
    await expect(first.getByLabel('آخر يوم')).toHaveValue(defaultLastDay(cairoDay(new Date())));
    await expect(page.getByRole('listitem').filter({ hasText: 'هنكتب تفريزات' })).toBeVisible();

    // One wrong card stops all six.
    await first.getByLabel('سعر العرض بالجنيه').fill('1400');
    await first.getByLabel(/^السعر قبل العرض/).fill('1000');
    await page.getByRole('button', { name: 'انشر', exact: true }).click();
    await expect(first.getByText('لازم يكون أعلى من سعر العرض')).toBeVisible();
    await first.getByLabel(/^السعر قبل العرض/).fill('1600');
    await page.getByRole('button', { name: 'انشر', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'اتضاف' })).toBeVisible();
    await expect(cards).toHaveCount(0);

    // The same post again: the five that were not changed are recognised.
    await page.getByLabel('البوست', { exact: true }).fill(HER_POST);
    await page.getByRole('button', { name: 'اقرأ العروض' }).click();
    await expect(page.getByText('فيه عرض بنفس السعر والتفاصيل')).toHaveCount(5);

    await page.goto(`${ADMIN}/offers`);
    const rows = page.getByRole('main').locator('li');
    for (const [place, name] of HER_NAMES.entries()) await expect(rows.nth(place)).toContainText(name);
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'عروض سخنة' })).toContainText(HER_NAMES[0]);
  });
```

- [ ] **Step 2: Add the words**

In `src/messages/ar.json`, inside `Admin`, after `offer`:

```json
"quick": {
  "title": "إضافة سريعة",
  "text": "البوست بيتقري هنا، ومفيش حاجة بتظهر للزباين قبل «انشر».",
  "post": "البوست",
  "postHint": "الصق البوست كله، وبين كل عرض والتاني سطر فاضي.",
  "read": "اقرأ العروض",
  "blank": "عرض فاضي",
  "none": "مفيش أي عرض فيه سعر في الكلام ده. ممكن إضافة عرض فاضي.",
  "skipped": "الكلام ده متحولش لعرض:",
  "card": "عرض {number}",
  "remove": "شيل عرض {number}",
  "replace": "القراءة من جديد هتمسح التعديلات اللي في العروض. أكيد؟",
  "replaceYes": "أيوه، اقرأ من جديد",
  "publish": "انشر",
  "publishing": "بيتنشر…",
  "already": "فيه عرض بنفس السعر والتفاصيل على الموقع.",
  "tooLong": "التفاصيل أطول من 300 حرف.",
  "tooMany": "أقصى حاجة 12 عرض في المرة.",
  "running": "العروض اللي على الموقع",
  "noRunning": "مفيش عروض دلوقتي.",
  "until": "لحد {date}",
  "stopped": "واقف",
  "stop": "أوقف",
  "stopName": "أوقف {name}",
  "restore": "رجّعه",
  "restoreName": "رجّعه {name}"
},
```

In the same file change `switches.moreText` to `"ضيفي عروض أو منتج أو قسم جديد"`.

In `src/messages/en.json`, inside `Admin`, after `offer`:

```json
"quick": {
  "title": "Quick add",
  "text": "Her post is read here. Clients see nothing before you press Publish.",
  "post": "Her post",
  "postHint": "Paste the whole post, with an empty line between one offer and the next.",
  "read": "Read the offers",
  "blank": "Empty offer",
  "none": "No offer with a price in this text. You can add an empty one.",
  "skipped": "This text did not become an offer:",
  "card": "Offer {number}",
  "remove": "Remove offer {number}",
  "replace": "Reading again replaces what you changed in the offers. Continue?",
  "replaceYes": "Yes, read again",
  "publish": "Publish",
  "publishing": "Publishing…",
  "already": "An offer with this price and contents is already on the site.",
  "tooLong": "The contents are longer than 300 letters.",
  "tooMany": "12 offers at most at a time.",
  "running": "Offers on the site",
  "noRunning": "No offers right now.",
  "until": "until {date}",
  "stopped": "Stopped",
  "stop": "Stop",
  "stopName": "Stop {name}",
  "restore": "Restore",
  "restoreName": "Restore {name}"
},
```

and `switches.moreText` to `"Add offers, a product or a category"`.

- [ ] **Step 3: Write `src/features/admin/components/quick-add.tsx`**

```tsx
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
```

- [ ] **Step 4: Write `src/app/[locale]/admin/quick/page.tsx`**

```tsx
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
```

- [ ] **Step 5: Link to it**

In `src/app/[locale]/admin/more/page.tsx`, above the «ضيف منتج» link:

```tsx
<Link href={adminHref('/quick')} className={button}>{t('quick.title')}</Link>
```

In `src/app/[locale]/admin/offers/page.tsx`, directly after `<PageTop … />`, add the line below, and import `buttonVariants` from `@/components/ui/button`, `Link` from `@/i18n/navigation` and `cn` from `@/lib/utils`:

```tsx
<Link href={adminHref('/quick')} className={cn(buttonVariants({ variant: 'outline' }), 'mb-4 min-h-12 w-full border-primary text-base')}>{t('quick.title')}</Link>
```

- [ ] **Step 6: Run the checks**

Run each:

```powershell
npm run typecheck
```

```powershell
npm run lint
```

```powershell
npm run test:e2e
```

Expected: no type or lint errors; every browser test passes, the new one included (the run builds the site, so it takes a few minutes).

- [ ] **Step 7: Commit**

```powershell
git add src e2e; git commit -m "Add the quick add screen" -m "Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>"
```

---

### Task 5: Stop a deal, or put it back

**Files:**
- Create: `src/features/admin/components/running-deals.tsx`
- Modify: `src/app/[locale]/admin/quick/page.tsx`
- Test: `e2e/staff.spec.ts`

**Interfaces:**
- Consumes: `setDealHidden(id, hidden)`, `isReady()`, `dayLabel(day, locale)`, `formatPrice(piastres, locale)`, `text(value, locale)`.
- Produces: `<RunningDeals deals={Running[]} />`, `type Running = { id: string; name: string; detail: string; hidden: boolean }`.

- [ ] **Step 1: Write the failing browser test**

Inside `test.describe('her phone', …)` in `e2e/staff.spec.ts`, at the end:

```ts
  test('adds a deal by hand, stops it and puts it back, but cannot edit or delete', async ({ browser }) => {
    const page = await as(browser, 'owner');
    await page.route('https://api.cloudinary.com/**', (route) =>
      route.fulfill({ json: { secure_url: PHOTO }, headers: { 'access-control-allow-origin': '*' } }));
    await page.goto(ADMIN);
    await page.getByRole('link', { name: 'المزيد' }).click();
    await page.getByRole('link', { name: 'إضافة سريعة' }).click();
    await page.getByRole('button', { name: 'عرض فاضي' }).click();
    const card = page.getByRole('group', { name: 'عرض 1' });
    await card.getByLabel('اسم العرض').fill('عرض الخميس');
    await card.getByLabel('العرض فيه إيه؟').fill('كيلو محشى');
    await card.getByLabel('سعر العرض بالجنيه').fill('٩٠');
    await fileBox(page).first().setInputFiles(await photo(page));
    await expect(page.getByRole('button', { name: 'شيل الصورة 1' })).toBeVisible();
    await page.getByRole('button', { name: 'انشر', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'اتضاف' })).toBeVisible();

    const client = await open(browser);
    const deals = client.getByRole('region', { name: 'عروض سخنة' });
    await client.goto('/');
    await expect(deals).toContainText('عرض الخميس');

    await page.getByRole('button', { name: 'أوقف عرض الخميس' }).click();
    await expect(page.getByRole('button', { name: 'رجّعه عرض الخميس' })).toBeVisible();
    await expect.poll(async () => { await client.reload(); return (await deals.textContent())?.includes('عرض الخميس'); }).toBe(false);
    await page.getByRole('button', { name: 'رجّعه عرض الخميس' }).click();
    await expect.poll(async () => { await client.reload(); return (await deals.textContent())?.includes('عرض الخميس'); }).toBe(true);

    await expect(page.getByRole('main').getByRole('button', { name: 'مسح' })).toHaveCount(0);
    await expect(page.getByRole('main').locator(`a[href*="/offers/"]`)).toHaveCount(0);

    // Signed out in the middle: the cards stay.
    await page.getByRole('button', { name: 'عرض فاضي' }).click();
    await page.getByRole('group', { name: 'عرض 1' }).getByLabel('اسم العرض').fill('لسه بيتكتب');
    await page.context().clearCookies();
    await page.getByRole('button', { name: 'انشر', exact: true }).click();
    await expect(page.getByRole('status').filter({ hasText: 'لازم تسجيل الدخول' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'عرض 1' }).getByLabel('اسم العرض')).toHaveValue('لسه بيتكتب');
  });
```

- [ ] **Step 2: Write `src/features/admin/components/running-deals.tsx`**

```tsx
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
```

- [ ] **Step 3: Show it on the page**

In `src/app/[locale]/admin/quick/page.tsx` add these imports:

```tsx
import { getLocale, getTranslations } from 'next-intl/server';
import { RunningDeals } from '@/features/admin/components/running-deals';
import { text } from '@/features/catalog/rules';
import type { Locale } from '@/features/catalog/types';
import { isReady } from '@/features/deals/rules';
import { dayLabel } from '@/lib/days';
import { formatPrice } from '@/lib/money';
```

(the first replaces the old `getTranslations` import). Replace the `const listed = …` line with:

```tsx
  const locale = (await getLocale()) as Locale;
  const deals = await loadDeals();
  const listed = deals.map(({ pricePiastres, contents, lastDay }) => ({ pricePiastres, contents, lastDay }));
  const running = deals.filter(isReady).filter((deal) => today <= deal.lastDay).map((deal) => ({
    id: deal.id, name: text(deal.name, locale), hidden: deal.hidden ?? false,
    detail: `${formatPrice(deal.pricePiastres, locale)} · ${t('quick.until', { date: dayLabel(deal.lastDay, locale) })}`,
  }));
```

and add `<RunningDeals deals={running} />` after `<QuickAdd … />`.

- [ ] **Step 4: Run the checks**

```powershell
npm run typecheck
```

```powershell
npm run lint
```

```powershell
npm run test:e2e
```

Expected: all pass. If the new names appear twice in an earlier test because the running list repeats them, scope that test's locator to the card or the list it means; do not change the screen.

- [ ] **Step 5: Commit**

```powershell
git add src e2e; git commit -m "Stop a running deal from the quick add screen" -m "Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>"
```

---

### Task 6: Share from an Android phone

**Files:**
- Create: `src/app/api/share/route.ts`, `src/app/manifest.ts`, `scripts/app-icons.ts`, `public/icons/icon-192.png`, `public/icons/icon-512.png`
- Test: `e2e/staff.spec.ts`

**Interfaces:**
- Consumes: `getStaff()`, `adminHref()`; the page reads `?text=`.
- Produces: `GET /api/share?text=…` → 303 to the quick screen when signed in, 404 otherwise; `/manifest.webmanifest`.

- [ ] **Step 1: Write the failing browser tests**

In `e2e/staff.spec.ts`, inside `test.describe('signed out', …)`:

```ts
  test('sharing to the site says nothing to a stranger', async ({ request }) => {
    const shared = await request.get('/api/share?text=x', { maxRedirects: 0 });
    expect(shared.status()).toBe(404);
    expect(await shared.text()).not.toContain(ADMIN.slice(1));
    const manifest = await (await request.get('/manifest.webmanifest')).text();
    expect(manifest).toContain('"/api/share"');
    expect(manifest).not.toContain(ADMIN.slice(1));
    for (const size of [192, 512]) expect((await request.get(`/icons/icon-${size}.png`)).status()).toBe(200);
  });
```

and inside `test.describe('her phone', …)`, **before** the test added in Task 5 (that one signs the context out):

```ts
  test('a post shared from the phone lands in the box', async ({ browser }) => {
    const page = await as(browser, 'owner');
    await page.goto(`/api/share?text=${encodeURIComponent('كيلو كفتة ب ٤٠٠ ج')}`);
    await expect(page).toHaveURL(new RegExp(`${ADMIN}/quick\\?text=`));
    await expect(page.getByLabel('البوست', { exact: true })).toHaveValue('كيلو كفتة ب ٤٠٠ ج');
  });
```

- [ ] **Step 2: Write `src/app/api/share/route.ts`**

```ts
import { adminHref } from '@/lib/admin-path';
import { getStaff } from '@/lib/session';

/**
 * Where an Android phone sends shared text. The manifest is public, so it names this address and not the dashboard's.
 * A stranger gets "not found" and learns nothing.
 */
export async function GET(request: Request) {
  if (!(await getStaff())) return new Response('Not found', { status: 404 });
  const shared = new URL(request.url).searchParams.get('text')?.slice(0, 4000);
  const query = shared ? `?text=${encodeURIComponent(shared)}` : '';
  return new Response(null, { status: 303, headers: { Location: `${adminHref('/quick')}${query}` } });
}
```

- [ ] **Step 3: Write `src/app/manifest.ts`**

```ts
import type { MetadataRoute } from 'next';

// Lets the site be added to a phone's home screen, and on Android listed when text is shared.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'صُنّاع السعادة',
    short_name: 'صُنّاع السعادة',
    lang: 'ar',
    dir: 'rtl',
    start_url: '/',
    display: 'standalone',
    background_color: '#fbf6ec',
    theme_color: '#fbf6ec',
    icons: [192, 512].flatMap((size) => (['any', 'maskable'] as const).map((purpose) => ({
      src: `/icons/icon-${size}.png`, sizes: `${size}x${size}`, type: 'image/png', purpose,
    }))),
    share_target: { action: '/api/share', method: 'GET', params: { text: 'text' } },
  };
}
```

- [ ] **Step 4: Write `scripts/app-icons.ts` and draw the icons**

```ts
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

// Her stamp, as in components/site/stamp.tsx, with room around it so a phone can cut the corners.
const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&display=block">
<style>
  body { margin: 0; width: 100vw; height: 100vh; display: grid; place-content: center; background: #4a2c1d; }
  svg { width: 78vw; color: #e7c46a; }
  text { font: 700 19px 'Aref Ruqaa'; fill: currentColor; text-anchor: middle; }
</style></head><body>
<svg viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 7.07"/>
  <circle cx="50" cy="50" r="39" fill="#2b1b14" stroke="currentColor" stroke-width="1.2"/>
  <text x="50" y="47">صُنّاع</text><text x="50" y="68">السعادة</text>
</svg></body></html>`;

async function main() {
  await mkdir('public/icons', { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome' });
  for (const size of [192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `public/icons/icon-${size}.png` });
    await page.close();
  }
  await browser.close();
}

main();
```

Run: `npx tsx scripts/app-icons.ts`, then open `public/icons/icon-512.png` and check that the Arabic letters are joined and the stamp is whole.

- [ ] **Step 5: Run the checks**

```powershell
npm run typecheck
```

```powershell
npm run lint
```

```powershell
npm run test:e2e
```

Expected: all pass.

- [ ] **Step 6: Commit**

```powershell
git add src e2e scripts public/icons; git commit -m "Accept her post from the phone's share list" -m "Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>"
```

---

### Task 7: Look at it, write it down

**Files:**
- Modify: `CLAUDE.md`, `Plans/quick-add-design.md` (status line), `Plans/phase-5-launch.md` (the list "Only you can do these")

- [ ] **Step 1: Look at the screen at 375 px**

Start the test server in the background (throwaway database, nothing real is touched):

```powershell
npx tsx e2e/server.ts --no-build
```

In the browser pane open `http://localhost:3100` followed by the test dashboard address in `e2e/run.ts`, sign in with the manager account in `e2e/.auth/run.json`, open «إضافة سريعة», paste `HER_POST` and read it. Look at it in Arabic and under `/en`, light and dark. Fix anything that overflows, is left-to-right in Arabic, or has a target under 44 px. Stop the server you started.

- [ ] **Step 2: Write it down**

In `CLAUDE.md`, after the section "The dashboard", add:

```markdown
### Quick add

`/quick` under the dashboard address turns her post into deals: `features/deals/read-post.ts` (plain rules, one offer per block of text), `features/admin/quick-actions.ts` (all cards or none; either role may add, stop and restore). `/api/share` receives text shared from an Android phone and answers "not found" to anyone signed out; `app/manifest.ts` must never name the dashboard address. Icons are drawn by `npx tsx scripts/app-icons.ts`.
```

In `Plans/quick-add-design.md` set the status line to `**Status:** built on the branch quick-add. Not yet on the live site.`

In `Plans/phase-5-launch.md`, under "Only you can do these", add:

```markdown
- [ ] On the live site, sign in to the dashboard and upload one photo.
- [ ] On an Android phone, add the site to the home screen, share a message from WhatsApp to it, and check that the quick add screen opens with the text.
```

- [ ] **Step 3: Last full check**

```powershell
npm test
```

```powershell
npm run typecheck
```

```powershell
npm run lint
```

```powershell
npm run test:e2e
```

Expected: all pass. Report the real numbers.

- [ ] **Step 4: Commit**

```powershell
git add CLAUDE.md Plans; git commit -m "Document the quick add screen" -m "Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>"
```

---

## Known limits

- Anyone who adds the site to an Android home screen gets it in their share list. For a client, sharing to it shows "Not found".
- Shared text travels in the address, so a very long post may be refused by the host. Pasting has no such limit.
- Sharing is only proved by a real Android phone.
- The rules read one offer per block. Two offers written with no empty line between them come out as one card, which the person must split by hand.
