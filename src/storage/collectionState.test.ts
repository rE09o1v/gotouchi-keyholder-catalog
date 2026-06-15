import {
  COLLECTION_STORAGE_KEY,
  clearCollectionState,
  loadCollectionState,
  saveCollectionState,
} from './collectionState';
import type { CollectionState } from '../domain/catalog';

const DATASET_VERSION = 'catalog-2026-06-16';

const COLLECTION = {
  1: { owned: true, wanted: false },
  2: { owned: true, wanted: true },
} satisfies CollectionState;

describe('collection state persistence', () => {
  it('saves a versioned v1 payload with the current dataset version', () => {
    expect(
      saveCollectionState(localStorage, DATASET_VERSION, COLLECTION),
    ).toBe(true);

    expect(JSON.parse(localStorage.getItem(COLLECTION_STORAGE_KEY) ?? '')).toEqual(
      {
        version: 1,
        datasetVersion: DATASET_VERSION,
        items: COLLECTION,
      },
    );
  });

  it('loads owned and wanted flags independently', () => {
    localStorage.setItem(
      COLLECTION_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        datasetVersion: DATASET_VERSION,
        items: COLLECTION,
      }),
    );

    expect(loadCollectionState(localStorage, DATASET_VERSION)).toEqual(COLLECTION);
  });

  it.each([
    ['malformed JSON', '{not-json'],
    [
      'an unsupported schema version',
      JSON.stringify({
        version: 2,
        datasetVersion: DATASET_VERSION,
        items: COLLECTION,
      }),
    ],
    [
      'a different dataset version',
      JSON.stringify({
        version: 1,
        datasetVersion: 'older-dataset',
        items: COLLECTION,
      }),
    ],
    [
      'an invalid item shape',
      JSON.stringify({
        version: 1,
        datasetVersion: DATASET_VERSION,
        items: { 1: { owned: 'yes', wanted: false } },
      }),
    ],
  ])('falls back to empty state for %s', (_case, storedValue) => {
    localStorage.setItem(COLLECTION_STORAGE_KEY, storedValue);

    expect(loadCollectionState(localStorage, DATASET_VERSION)).toEqual({});
  });

  it('does not throw when reading storage fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(() => loadCollectionState(localStorage, DATASET_VERSION)).not.toThrow();
    expect(loadCollectionState(localStorage, DATASET_VERSION)).toEqual({});
  });

  it('does not throw when writing storage fails', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota exceeded', 'QuotaExceededError');
    });

    expect(
      saveCollectionState(localStorage, DATASET_VERSION, COLLECTION),
    ).toBe(false);
  });

  it('clears only the collection state key', () => {
    localStorage.setItem(COLLECTION_STORAGE_KEY, 'saved-state');
    localStorage.setItem('unrelated-key', 'keep-me');

    expect(clearCollectionState(localStorage)).toBe(true);

    expect(localStorage.getItem(COLLECTION_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem('unrelated-key')).toBe('keep-me');
  });

  it('does not throw when removing storage fails', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(clearCollectionState(localStorage)).toBe(false);
  });
});
