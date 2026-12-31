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
