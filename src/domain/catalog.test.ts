import {
  applyCatalogFilters,
  getCatalogSummary,
  normalizeSearchText,
  type CatalogFilters,
  type CatalogItem,
  type CollectionState,
} from './catalog';

const ITEMS = [
  {
    no: 1,
    prefecture: '東京',
    region: '関東',
    design: 'TOKYO Tower',
    character: 'Rabbit',
    note: 'Limited Edition',
    imageUrl: 'https://example.com/1.jpg',
  },
  {
    no: 2,
    prefecture: '神奈川',
    region: '関東',
    design: '横浜',
    character: 'うさぎ',
    note: '',
    imageUrl: 'https://example.com/2.jpg',
  },
  {
    no: 3,
    prefecture: '大阪',
    region: '関西',
    design: 'たこ焼き',
    character: 'くま',
    note: '交換候補',
    imageUrl: 'https://example.com/3.jpg',
  },
] satisfies CatalogItem[];

const COLLECTION = {
  1: { owned: true, wanted: true },
  2: { owned: true, wanted: false },
  3: { owned: false, wanted: true },
} satisfies CollectionState;

const ALL_FILTERS = {
  query: '',
  region: '',
  prefecture: '',
  status: 'all',
} satisfies CatalogFilters;

describe('normalizeSearchText', () => {
  it('normalizes NFKC, trims surrounding whitespace, and folds case', () => {
    expect(normalizeSearchText('  ＴｏＫＹｏ　')).toBe('tokyo');
  });

  it('returns an empty string for whitespace-only input', () => {
    expect(normalizeSearchText(' \n\t　')).toBe('');
  });
});

describe('applyCatalogFilters', () => {
  it.each([
    ['number', '１', 1],
    ['zero-padded number', '001', 1],
    ['No. zero-padded number', 'No. 001', 1],
    ['prefecture', '  東京  ', 1],
    ['region', '関西', 3],
    ['design with NFKC and case folding', 'ｔｏｋｙｏ', 1],
    ['character with case folding', 'RABBIT', 1],
    ['note with case folding', 'LIMITED', 1],
  ])('searches the %s field', (_field, query, expectedNo) => {
    const result: CatalogItem[] = applyCatalogFilters(
      ITEMS,
      { ...ALL_FILTERS, query },
      COLLECTION,
    );

    expect(result.map((item) => item.no)).toEqual([expectedNo]);
  });

  it('combines query, region, prefecture, and status filters with AND', () => {
    const result: CatalogItem[] = applyCatalogFilters(
      ITEMS,
      {
        query: 'tower',
        region: '関東',
        prefecture: '東京',
        status: 'owned',
      },
      COLLECTION,
    );

    expect(result.map((item) => item.no)).toEqual([1]);
  });

  it('returns no records when any active filter does not match', () => {
    const result: CatalogItem[] = applyCatalogFilters(
      ITEMS,
      {
        query: 'tower',
        region: '関西',
        prefecture: '東京',
        status: 'owned',
      },
      COLLECTION,
    );

    expect(result).toEqual([]);
  });

  it('treats owned and wanted as independent states', () => {
    const owned: CatalogItem[] = applyCatalogFilters(
      ITEMS,
      { ...ALL_FILTERS, status: 'owned' },
      COLLECTION,
    );
    const wanted: CatalogItem[] = applyCatalogFilters(
      ITEMS,
      { ...ALL_FILTERS, status: 'wanted' },
      COLLECTION,
    );

    expect(owned.map((item) => item.no)).toEqual([1, 2]);
    expect(wanted.map((item) => item.no)).toEqual([1, 3]);
  });

  it('treats missing collection state as neither owned nor wanted', () => {
    const result: CatalogItem[] = applyCatalogFilters(
      ITEMS,
      { ...ALL_FILTERS, status: 'owned' },
      {},
    );

    expect(result).toEqual([]);
  });
});

describe('getCatalogSummary', () => {
  it('counts total, owned, wanted, both, and untracked records', () => {
    const items = [
      ...ITEMS,
      {
        no: 4,
        prefecture: '北海道',
        region: '北海道・東北',
        design: '雪',
        character: '',
        note: '',
        imageUrl: 'https://example.com/4.jpg',
      },
    ] satisfies CatalogItem[];

    expect(getCatalogSummary(items, COLLECTION)).toEqual({
      total: 4,
      owned: 2,
      wanted: 2,
      both: 1,
      untracked: 1,
    });
  });
});
