import type { Deal } from './types';

// From her posters and posts. `npm run seed` copies these into an empty database, `npm run add-deals` into one that has offers.
// From then on they are edited in the dashboard. A deal shows only when it has `contents` and `lastDay`.
// What one is waiting for is written above it. Do not guess the answers: ask her.

// Her post of 27 December 2026 says "this week". The user chose Thursday the 31st.
const LAST_DAY = '2026-12-31';

export const deals: Deal[] = [
  // Still unknown: how heavy one bag is. Add it to `contents` when she says.
  {
    id: 'five-bags',
    name: { ar: 'عرض الـ5: خمس أكياس خضار', en: 'Five bags of vegetables' },
    pricePiastres: 18000,
    contents: {
      ar: '5 أكياس من صنف واحد: قلقاس، أو فاصوليا، أو سبانخ، أو خضار مشكل، أو طماطم متسبكة',
      en: '5 bags of one kind: taro, green beans, spinach, mixed vegetables, or cooked tomatoes',
    },
    image: '/photos/taro.jpg',
    poster: '/photos/deals/five-bags-poster-2.jpg',
    lastDay: LAST_DAY,
  },
  {
    id: 'mahshi-mixed-4kg',
    name: { ar: 'عرض المحاشي المشكل: 4 كيلو', en: 'Mixed mahshi: 4 kg' },
    pricePiastres: 40000,
    contents: { ar: '4 كيلو محشي مشكل (كوسة وفلفل وبدنجان)، جاهز على التسوية', en: '4 kg of mixed mahshi (zucchini, pepper and eggplant), ready to cook' },
    image: '/photos/deals/mahshi-mixed.jpg',
    lastDay: LAST_DAY,
  },
  {
    id: 'mahshi-cabbage-4kg',
    name: { ar: 'عرض محشي الكرنب: 4 كيلو', en: 'Cabbage mahshi: 4 kg' },
    pricePiastres: 40000,
    contents: { ar: '4 كيلو محشي كرنب، جاهز على التسوية', en: '4 kg of cabbage mahshi, ready to cook' },
    image: '/photos/deals/mahshi-cabbage-4kg.jpg',
    lastDay: LAST_DAY,
  },
  {
    id: 'week-53-1',
    name: { ar: 'تفريزات كفتة واستربس + وراك هدية', en: 'Freezer box: kofta and strips, free thighs' },
    pricePiastres: 145000,
    contents: { ar: 'كيلو كفتة، كيلو برجر، كيلو شاورما فراخ، كيلو استربس، وعليهم كيلو وراك هدية', en: '1 kg each of kofta, burger, chicken shawarma and strips, plus 1 kg of thighs free' },
    lastDay: LAST_DAY,
  },
  {
    id: 'week-53-2',
    name: { ar: 'تفريزات بانيه وكفتة فراخ + فرخة هدية', en: 'Freezer box: chicken pane and kofta, free chicken' },
    pricePiastres: 125000,
    contents: { ar: 'كيلو بانيه قلي، كيلو بانيه شوي، كيلو كفتة فراخ، كيلو شاورما فراخ، وعليهم فرخة هدية', en: '1 kg each of frying pane, grilling pane, chicken kofta and chicken shawarma, plus a free chicken' },
    lastDay: LAST_DAY,
  },
  {
    id: 'week-53-3',
    name: { ar: 'تفريزات كفتة رز وبرجر + عصاج هدية', en: 'Freezer box: rice kofta and burger, free mince' },
    pricePiastres: 145000,
    contents: { ar: 'كيلو كفتة رز، كيلو برجر، كيلو كفتة، كيلو بانيه قلي، وعليهم كيلو عصاج هدية', en: '1 kg each of rice kofta, burger, kofta and frying pane, plus 1 kg of cooked mince free' },
    lastDay: LAST_DAY,
  },
  {
    id: 'week-53-4',
    name: { ar: 'تفريزات حواوشي وشيش + وراك هدية', en: 'Freezer box: hawawshi and shish, free thighs' },
    pricePiastres: 125000,
    contents: { ar: 'كيلو خلطة حواوشي، كيلو شيش طاووق، كيلو شاورما فراخ، فرخة متبلة للشوي، وعليهم كيلو وراك هدية', en: '1 kg each of hawawshi mix, shish tawook and chicken shawarma, a marinated chicken for grilling, plus 1 kg of thighs free' },
    lastDay: LAST_DAY,
  },
  {
    id: 'week-53-5',
    name: { ar: 'تفريزات عصاج ووراك + بانيه هدية', en: 'Freezer box: mince and thighs, free pane' },
    pricePiastres: 125000,
    contents: { ar: 'كيلو عصاج، كيلو وراك متبلة، كيلو كفتة رز، كيلو كفتة، كيلو برجر، وعليهم كيلو بانيه قلي هدية', en: '1 kg each of cooked mince, marinated thighs, rice kofta, kofta and burger, plus 1 kg of frying pane free' },
    lastDay: LAST_DAY,
  },
  {
    id: 'week-53-6',
    name: { ar: 'تفريزات بانيه وشيش + فرخة هدية', en: 'Freezer box: pane and shish, free chicken' },
    pricePiastres: 135000,
    contents: { ar: 'كيلو كفتة لحمة بانيه، كيلو شيش طاووق، كيلو شاورما فراخ، كيلو استربس، وعليهم فرخة هدية', en: '1 kg each of beef kofta pane, shish tawook, chicken shawarma and strips, plus a free chicken' },
    lastDay: LAST_DAY,
  },
  // Waiting for: one photo of the bars without writing on it, the last day, and a yes that 350 was the real price before.
  {
    id: 'ten-chocolates',
    name: { ar: '10 قطع شوكولاتة', en: '10 chocolate bars' },
    pricePiastres: 30000,
    contents: { ar: '10 قطع، سادة أو بالكريسبي المقرمش', en: '10 pieces, plain or crispy' },
    poster: '/photos/deals/ten-chocolates-poster.jpg',
  },
];
