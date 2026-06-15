import { CATALOG_ITEMS, DATASET_VERSION } from './catalog';

interface CatalogRecord {
  no: number;
  prefecture: string;
  region: string;
  design: string;
  character: string;
  note: string;
  imageUrl: string;
}

describe('catalog dataset', () => {
  it('contains exactly 150 records numbered consecutively from 1 through 150', () => {
    const items = CATALOG_ITEMS as CatalogRecord[];

    expect(items).toHaveLength(150);
    expect(items.map((item) => item.no)).toEqual(
      Array.from({ length: 150 }, (_, index) => index + 1),
    );
  });

  it('maps the source columns into stable catalog fields', () => {
    expect(CATALOG_ITEMS[0]).toEqual({
      no: 1,
      prefecture: '北海道',
      region: '北海道・東北',
      design: '北海道',
      character: 'うさぎ',
      note: '',
      imageUrl:
        'https://kusamushirikenntei.com/wp-content/uploads/2026/01/IMG_0083.jpg',
    });
  });

  it('retains records whose optional region or character is blank', () => {
    const items = CATALOG_ITEMS as CatalogRecord[];

    expect(items.find((item) => item.no === 7)).toMatchObject({
      prefecture: '北海道',
      region: '',
      design: '函館の夜景',
      character: '',
    });
    expect(items.find((item) => item.no === 150)).toMatchObject({
      prefecture: 'その他',
      region: '',
      design: 'お買い物',
      character: '',
    });
  });

  it('provides a non-empty dataset version for persisted-state compatibility', () => {
    expect(DATASET_VERSION).toEqual(expect.any(String));
    expect(DATASET_VERSION.trim()).not.toBe('');
  });
});
