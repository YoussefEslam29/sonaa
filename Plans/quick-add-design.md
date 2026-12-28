# صُنّاع السعادة — Quick add for deals

**Status:** design agreed in chat on 29 December 2026. Waiting for your read of this file. No code yet.
**What this file is:** one new dashboard screen that turns her post into deals on the site.
**Goes with:** [idea.md](idea.md), [technical.md](technical.md), [HOME_UI.md](HOME_UI.md).

---

## 1. Why

She posts new deals on Facebook or in the WhatsApp group. Someone has to read them and type each one into the offers form. Her post of 27 December held six deals in one message, so that is six forms.

**Goal:** a post like that one is on the site in about a minute, by you or by her, at no cost.

## 2. What you decided

| Question | Your answer |
|---|---|
| Which ways to get deals in? | All: paste or share, a simple screen for her, Facebook import, and sending posts to Claude |
| Last day when the post has none | This Thursday, changeable before saving |
| How to read a post | Simple rules in our own code. No AI, no outside service |

This design covers paste, share and her screen. Facebook import gets its own design later. Sending posts to Claude needs no code.

## 3. The screen: «إضافة سريعة»

Reached from the offers page (you) and from «المزيد» (her). The address is the dashboard address plus `/quick`, always built with `adminHref('/quick')`.

**Step 1.** One big box for her post, and the button «اقرأ العروض». A second button, «عرض فاضي», adds an empty card for a poster that has no text.

**Step 2.** One card for each deal:

| Field | Filled from the post | Needed |
|---|---|---|
| Name | Yes | Yes |
| What is in it | Yes | Yes |
| Price | Yes | Yes |
| Price before | If the post says «بدل» | No |
| Last day | This Thursday | Yes |
| Photo without writing | No, you pick it | No. Without it her stamp shows |
| Her poster | No, you pick it | No |

Each card can be changed or removed. Text the screen did not turn into a deal is listed under the cards, so nothing disappears without you seeing it.

**Step 3.** «انشر» saves all the cards. Either all are saved or none, and a card with a problem says what it is. What you typed stays on the screen.

**Running deals** are listed under the box, each with «أوقف» to take it off the site, and «رجّعه» to put it back.

## 4. How a post is read

Arabic digits are read like western ones.

| Rule | Detail |
|---|---|
| One deal per block | Blocks are separated by blank lines |
| A block needs a price | The last number that follows «ب» or comes before «ج» or «جنيه». So «4 كيلو» is not a price |
| No price | The block is not a deal (her intro line, for example) |
| Old price | A number after «بدل» |
| What is in it | The block without the price. Runs of dots and line breaks become «، ». Emojis are dropped. Her spelling stays |
| Name, with a gift | The first two items without «كيلو», then «+», the gift and «هدية». Example: «كفتة وبرجر + وراك هدية» |
| Name, without a gift | The text before the price, cut at «(» and at 80 letters |
| More than 300 letters | The card says it is too long and waits for you to shorten it |
| Already on the site | A warning when a deal that has not ended has the same price and contents. You can still publish it |

**Last day:** the coming Thursday in Cairo time. On a Thursday it is the Thursday of the next week.

The rules will not read every post correctly. That is why nothing is published before you see the cards.

## 5. Who may do what

| Action | Her (`owner`) | You (`manager`) |
|---|---|---|
| Add deals with this screen | Yes, new | Yes |
| Stop a running deal, or put it back | Yes, new | Yes |
| Edit or delete a deal | No | Yes |

Both new actions run inside `staffAction('owner', …)`, which allows both of you.

## 6. Sharing from the phone (Android)

After the site is added to the home screen, sharing her text from WhatsApp shows the site in the list, and the screen opens with the text in the box.

- It needs a web manifest with a share target, and PNG icons at 192 and 512 pixels made from her stamp.
- The manifest is public, so it names `/api/share`, never the dashboard address. That route sends a signed-in person to the quick add screen with the text. Anyone else gets "not found" and learns nothing.
- Only text is shared. A photo is picked on the screen.
- iPhone does not offer this. Paste works there.
- It can only be proved on a real Android phone. Until then it counts as not tested.

Pasting works without any of this, so it is built and checked first.

## 7. How it is built

| Part | Job |
|---|---|
| `features/deals/read-post.ts` | Takes the post text, returns deal drafts and the text it skipped. Plain function, no database |
| `features/deals/rules.ts` | Gains the default last day, and the "already on the site" check |
| `features/admin/quick-actions.ts` | Publish the cards; stop or restart a deal. Uses the existing `offerInput` checks, and also requires contents and a last day |
| `features/admin/components/quick-add.tsx` | The box, the cards and the running list. Uses the existing photo picker and form fields |
| `app/[locale]/admin/quick/page.tsx` | The page, with `requireStaff()` |
| `app/api/share/route.ts`, `app/manifest.ts` | Sharing from the phone |

Deals are stored in the same offers collection, so the slider, the deal page and the offers form work as they do now. Saving calls `updateTag('offers')`, so the site shows them at once. They appear in the order they had in the post. At most 12 cards are saved at a time. Words go in `ar.json` and `en.json`. The English name stays empty, and the English site then shows the Arabic one.

## 8. When things go wrong

| Situation | What happens |
|---|---|
| Nothing in the text has a price | A message says no deal was found, and offers the empty card |
| A photo fails to upload | The card keeps everything else, as the offer form does today |
| Signed out while working | Publish says to sign in, and the cards stay on the screen |
| Pressing «اقرأ العروض» again after editing cards | It asks before replacing them |

## 9. Tests

- **Reading:** her post of 27 December gives six deals priced 1450, 1250, 1450, 1250, 1250 and 1350, with six different names, and the intro line is skipped. Her two محاشي captions give 400 each.
- **Last day:** every day of the week, Thursday included.
- **In the browser:** paste, change a card, publish, see the deals on the home page. As her: add and stop a deal, with no edit or delete. The new page joins the accessibility check.
- **Share route:** signed out gets "not found", and the answer holds no dashboard address.
- **By hand, on the live site:** sign in and upload one photo from the dashboard. Neither had been tried there as of 25 December.

## 10. Not in this design

Facebook import, AI reading, sharing a photo straight into the screen, and reading the words on a poster.
