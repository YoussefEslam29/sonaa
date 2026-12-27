// Puts the deals of data.ts that have a last day into MongoDB. Safe to run again, but it writes over what
// the dashboard changed on these same deals. Other offers are left alone.
//   npm run add-deals
import mongoose from 'mongoose';
import { deals } from '../src/features/deals/data';
import { connectDb } from '../src/lib/db';
import { OfferModel } from '../src/models/offer';

async function main() {
  await connectDb();
  let added = 0;
  let changed = 0;
  // Backwards, one at a time: the newest offer is shown first, so the first in the file must be saved last.
  for (const { id, ...deal } of deals.filter((item) => item.lastDay).reverse()) {
    const result = await OfferModel.updateOne({ _id: id }, { $set: deal }, { upsert: true });
    added += result.upsertedCount;
    changed += result.modifiedCount;
  }
  console.log(`${added} new deals, ${changed} changed.`);
}

main().finally(() => mongoose.disconnect());
