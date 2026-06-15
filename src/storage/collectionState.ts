import type {
  CollectionItemState,
  CollectionState,
} from '../domain/catalog';

export const COLLECTION_STORAGE_KEY = 'gotouchi-keyholder-collection';

interface CollectionPayloadV1 {
  version: 1;
  datasetVersion: string;
  items: CollectionState;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isCollectionItemState(
  value: unknown,
): value is CollectionItemState {
  return (
    isPlainObject(value) &&
    typeof value.owned === 'boolean' &&
    typeof value.wanted === 'boolean'
  );
}

function parseCollectionState(value: unknown): CollectionState | null {
  if (!isPlainObject(value)) {
    return null;
  }

  const entries = Object.entries(value);
  const state: CollectionState = {};

  for (const [rawNo, itemState] of entries) {
    const no = Number(rawNo);
    if (
      !Number.isSafeInteger(no) ||
      no <= 0 ||
      !isCollectionItemState(itemState)
    ) {
      return null;
    }

    state[no] = {
      owned: itemState.owned,
      wanted: itemState.wanted,
    };
  }

  return state;
}

export function loadCollectionState(
  storage: Storage,
  datasetVersion: string,
): CollectionState {
  try {
    const storedValue = storage.getItem(COLLECTION_STORAGE_KEY);
    if (storedValue === null) {
      return {};
    }

    const payload: unknown = JSON.parse(storedValue);
    if (
      !isPlainObject(payload) ||
      payload.version !== 1 ||
      payload.datasetVersion !== datasetVersion
    ) {
      return {};
    }

    return parseCollectionState(payload.items) ?? {};
  } catch {
    return {};
  }
}

export function saveCollectionState(
  storage: Storage,
  datasetVersion: string,
  state: CollectionState,
): boolean {
  const payload: CollectionPayloadV1 = {
    version: 1,
    datasetVersion,
    items: state,
  };

  try {
    storage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearCollectionState(storage: Storage): boolean {
  try {
    storage.removeItem(COLLECTION_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
