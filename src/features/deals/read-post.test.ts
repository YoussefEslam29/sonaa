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
