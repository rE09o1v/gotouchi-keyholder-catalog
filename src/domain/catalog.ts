export interface CatalogItem {
  no: number;
  prefecture: string;
  region: string;
  design: string;
  character: string;
  note: string;
  imageUrl: string;
}

export interface CollectionItemState {
  owned: boolean;
  wanted: boolean;
}

export type CollectionState = Record<number, CollectionItemState>;

export type CatalogStatusFilter = 'all' | 'owned' | 'wanted';

export interface CatalogFilters {
  query: string;
  region: string;
  prefecture: string;
  status: CatalogStatusFilter;
}

export interface CatalogSummary {
  total: number;
  owned: number;
  wanted: number;
  both: number;
  untracked: number;
}

export function normalizeSearchText(value: string): string {
  return value.normalize('NFKC').trim().toLowerCase();
}

function matchesQuery(item: CatalogItem, normalizedQuery: string): boolean {
  if (normalizedQuery === '') {
    return true;
  }

  const itemNo = String(item.no);
  const paddedItemNo = itemNo.padStart(3, '0');

  return [
    itemNo,
    paddedItemNo,
    `No. ${itemNo}`,
    `No. ${paddedItemNo}`,
    item.prefecture,
    item.region,
    item.design,
    item.character,
    item.note,
  ].some((value) => normalizeSearchText(value).includes(normalizedQuery));
}

export function applyCatalogFilters(
  items: readonly CatalogItem[],
  filters: CatalogFilters,
  collection: CollectionState,
): CatalogItem[] {
  const normalizedQuery = normalizeSearchText(filters.query);

  return items.filter((item) => {
    const state = collection[item.no];
    const matchesStatus =
      filters.status === 'all' ||
      (filters.status === 'owned' && state?.owned === true) ||
      (filters.status === 'wanted' && state?.wanted === true);

    return (
      matchesQuery(item, normalizedQuery) &&
      (filters.region === '' || item.region === filters.region) &&
      (filters.prefecture === '' ||
        item.prefecture === filters.prefecture) &&
      matchesStatus
    );
  });
}

export function getCatalogSummary(
  items: readonly CatalogItem[],
  collection: CollectionState,
): CatalogSummary {
  let owned = 0;
  let wanted = 0;
  let both = 0;
  let untracked = 0;

  for (const item of items) {
    const state = collection[item.no];
    const isOwned = state?.owned === true;
    const isWanted = state?.wanted === true;

    if (isOwned) {
      owned += 1;
    }
    if (isWanted) {
      wanted += 1;
    }
    if (isOwned && isWanted) {
      both += 1;
    }
    if (!isOwned && !isWanted) {
      untracked += 1;
    }
  }

  return {
    total: items.length,
    owned,
    wanted,
    both,
    untracked,
  };
}
