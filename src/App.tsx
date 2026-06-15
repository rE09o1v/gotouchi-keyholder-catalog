import { useEffect, useMemo, useReducer, useState } from 'react';
import { CATALOG_ITEMS, DATASET_VERSION } from './data/catalog';
import {
  applyCatalogFilters,
  getCatalogSummary,
  type CatalogFilters,
  type CatalogItem,
  type CollectionState,
} from './domain/catalog';
import {
  clearCollectionState,
  loadCollectionState,
  saveCollectionState,
} from './storage/collectionState';

interface AppProps {
  items?: readonly CatalogItem[];
  storage?: Storage | null;
  datasetVersion?: string;
}

const INITIAL_FILTERS: CatalogFilters = {
  query: '',
  region: '',
  prefecture: '',
  status: 'all',
};

const JAPANESE_COLLATOR = new Intl.Collator('ja');

type PersistenceOperation = 'none' | 'save' | 'clear';

interface CollectionModel {
  items: CollectionState;
  persistenceOperation: PersistenceOperation;
  revision: number;
}

type CollectionAction =
  | {
      type: 'toggle';
      itemNo: number;
      field: 'owned' | 'wanted';
    }
  | { type: 'clear' }
  | { type: 'restore'; items: CollectionState };

interface CollectionInitializer {
  storage: Storage | null;
  datasetVersion: string;
}

function initializeCollectionModel({
  storage,
  datasetVersion,
}: CollectionInitializer): CollectionModel {
  return {
    items: storage ? loadCollectionState(storage, datasetVersion) : {},
    persistenceOperation: 'none',
    revision: 0,
  };
}

function collectionReducer(
  current: CollectionModel,
  action: CollectionAction,
): CollectionModel {
  if (action.type === 'clear') {
    return {
      items: {},
      persistenceOperation: 'clear',
      revision: current.revision + 1,
    };
  }

  if (action.type === 'restore') {
    return {
      items: action.items,
      persistenceOperation: 'save',
      revision: current.revision + 1,
    };
  }

  const previous = current.items[action.itemNo] ?? {
    owned: false,
    wanted: false,
  };
  const itemState = {
    ...previous,
    [action.field]: !previous[action.field],
  };
  const next = { ...current.items };

  if (!itemState.owned && !itemState.wanted) {
    delete next[action.itemNo];
  } else {
    next[action.itemNo] = itemState;
  }

  return {
    items: next,
    persistenceOperation: 'save',
    revision: current.revision + 1,
  };
}

function getBrowserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function uniqueSorted(values: readonly string[]): string[] {
  return [...new Set(values.filter(Boolean))].sort(JAPANESE_COLLATOR.compare);
}

function CatalogCard({
  item,
  state,
  imageFailed,
  onImageError,
  onToggle,
}: {
  item: CatalogItem;
  state: { owned: boolean; wanted: boolean };
  imageFailed: boolean;
  onImageError: () => void;
  onToggle: (field: 'owned' | 'wanted') => void;
}) {
  return (
    <article
      className="catalog-card"
      aria-label={`No. ${item.no} ${item.design}`}
    >
      <div className="card-image-frame">
        <span className="card-number" aria-hidden="true">
          No. {String(item.no).padStart(3, '0')}
        </span>
        {imageFailed ? (
          <div className="image-fallback">
            <span aria-hidden="true">IMAGE OFF</span>
            <strong>画像を表示できません</strong>
          </div>
        ) : (
          <img
            className="catalog-image"
            src={item.imageUrl}
            alt={`${item.design}のキーホルダー`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            width="600"
            height="600"
            onError={onImageError}
          />
        )}
      </div>

      <div className="card-copy">
        <div className="route-line">
          <span>{item.region || '地域未分類'}</span>
          <span aria-hidden="true">→</span>
          <strong>{item.prefecture}</strong>
        </div>
        <h2>{item.design}</h2>
        <div className="card-tags" aria-label="登録情報">
          {item.character && <span>{item.character}</span>}
          {item.note && <span>{item.note}</span>}
          {!item.character && !item.note && <span>旅の記録</span>}
        </div>
      </div>

      <div className="collection-toggles">
        <label className="collection-toggle collection-toggle-owned">
          <input
            type="checkbox"
            checked={state.owned}
            onChange={() => onToggle('owned')}
            aria-label={`No. ${item.no} 持ってる`}
          />
          <span aria-hidden="true" className="check-mark">
            ✓
          </span>
          <span>持ってる</span>
        </label>
        <label className="collection-toggle collection-toggle-wanted">
          <input
            type="checkbox"
            checked={state.wanted}
            onChange={() => onToggle('wanted')}
            aria-label={`No. ${item.no} 探してる`}
          />
          <span aria-hidden="true" className="check-mark">
            ◎
          </span>
          <span>探してる</span>
        </label>
      </div>
    </article>
  );
}

export function App({
  items = CATALOG_ITEMS,
  storage,
  datasetVersion = DATASET_VERSION,
}: AppProps) {
  const activeStorage = useMemo(
    () => (storage === undefined ? getBrowserStorage() : storage),
    [storage],
  );
  const [filters, setFilters] = useState<CatalogFilters>(INITIAL_FILTERS);
  const [collectionModel, dispatchCollection] = useReducer(
    collectionReducer,
    {
      storage: activeStorage,
      datasetVersion,
    },
    initializeCollectionModel,
  );
  const collection = collectionModel.items;
  const [undoCollection, setUndoCollection] =
    useState<CollectionState | null>(null);
  const [persistenceMessage, setPersistenceMessage] = useState('');
  const [failedImages, setFailedImages] = useState<Set<number>>(
    () => new Set(),
  );

  useEffect(() => {
    if (
      !activeStorage ||
      collectionModel.persistenceOperation === 'none'
    ) {
      return;
    }

    const persisted =
      collectionModel.persistenceOperation === 'clear'
        ? clearCollectionState(activeStorage)
        : saveCollectionState(
            activeStorage,
            datasetVersion,
            collectionModel.items,
          );

    setPersistenceMessage(
      persisted
        ? ''
        : collectionModel.persistenceOperation === 'clear'
          ? '記録の削除を保存できません'
          : '保存できません',
    );
  }, [activeStorage, collectionModel, datasetVersion]);

  const regions = useMemo(
    () => uniqueSorted(items.map((item) => item.region)),
    [items],
  );
  const prefectures = useMemo(
    () => uniqueSorted(items.map((item) => item.prefecture)),
    [items],
  );
  const summary = useMemo(
    () => getCatalogSummary(items, collection),
    [items, collection],
  );
  const filteredItems = useMemo(
    () => applyCatalogFilters(items, filters, collection),
    [items, filters, collection],
  );

  const updateFilter = <Key extends keyof CatalogFilters>(
    key: Key,
    value: CatalogFilters[Key],
  ) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const toggleCollectionState = (
    itemNo: number,
    field: 'owned' | 'wanted',
  ) => {
    setUndoCollection(null);
    dispatchCollection({ type: 'toggle', itemNo, field });
  };

  const clearFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const deleteCollection = () => {
    if (Object.keys(collection).length === 0) {
      return;
    }

    setUndoCollection(collection);
    dispatchCollection({ type: 'clear' });
  };

  const undoDeleteCollection = () => {
    if (!undoCollection) {
      return;
    }

    dispatchCollection({ type: 'restore', items: undoCollection });
    setUndoCollection(null);
  };

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-copy">
          <p className="eyebrow">JAPAN TRAVEL KEEPSAKE ARCHIVE</p>
          <h1>
            <span>ご当地キーホルダー</span>
            日本の旅先ステッカーブック
          </h1>
          <p className="hero-lead">
            旅先で出会った小さな風景を、持っているものも、
            これから探すものも一冊に。
          </p>
        </div>
        <div className="hero-stamp" aria-hidden="true">
          <span>旅の</span>
          <strong>収集帖</strong>
          <small>全 {items.length} 景</small>
        </div>
      </header>

      <main>
        <section className="control-panel" aria-labelledby="filter-title">
          <div className="control-heading">
            <div>
              <p className="section-kicker">ITINERARY SEARCH</p>
              <h2 id="filter-title">旅程から探す</h2>
            </div>
            <p className="result-announce" aria-live="polite">
              一致 {filteredItems.length}件
            </p>
          </div>

          <div className="filter-grid">
            <label className="field field-search">
              <span>検索</span>
              <input
                type="search"
                value={filters.query}
                onChange={(event) => updateFilter('query', event.target.value)}
                placeholder="番号・地名・モチーフ・キャラ"
              />
            </label>
            <label className="field">
              <span>地域</span>
              <select
                value={filters.region}
                onChange={(event) =>
                  updateFilter('region', event.target.value)
                }
              >
                <option value="">すべての地域</option>
                {regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>都道府県</span>
              <select
                value={filters.prefecture}
                onChange={(event) =>
                  updateFilter('prefecture', event.target.value)
                }
              >
                <option value="">すべての都道府県</option>
                {prefectures.map((prefecture) => (
                  <option key={prefecture} value={prefecture}>
                    {prefecture}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>状態</span>
              <select
                value={filters.status}
                onChange={(event) =>
                  updateFilter(
                    'status',
                    event.target.value as CatalogFilters['status'],
                  )
                }
              >
                <option value="all">すべての状態</option>
                <option value="owned">持ってる</option>
                <option value="wanted">探してる</option>
              </select>
            </label>
          </div>

          <div className="panel-actions">
            <button type="button" className="button-quiet" onClick={clearFilters}>
              フィルターをクリア
            </button>
            {undoCollection && (
              <button
                type="button"
                className="button-undo"
                onClick={undoDeleteCollection}
              >
                元に戻す
              </button>
            )}
            <button
              type="button"
              className="button-danger"
              onClick={deleteCollection}
            >
              記録を削除
            </button>
          </div>
          <p
            className="persistence-message"
            aria-live="polite"
            aria-atomic="true"
          >
            {persistenceMessage}
          </p>
        </section>

        <section className="summary-strip" aria-label="コレクション集計">
          <p>全件 {summary.total}</p>
          <p>持ってる {summary.owned}</p>
          <p>探してる {summary.wanted}</p>
          <p>両方 {summary.both}</p>
          <p>未記録 {summary.untracked}</p>
          <p className="summary-match">一致 {filteredItems.length}</p>
        </section>

        <section className="catalog-section" aria-labelledby="catalog-title">
          <div className="catalog-heading">
            <div>
              <p className="section-kicker">DESTINATION LABELS</p>
              <h2 id="catalog-title">旅先のステッカー</h2>
            </div>
            <p>チェックはこの端末に保存されます</p>
          </div>

          {filteredItems.length === 0 ? (
            <div className="empty-state" role="status">
              <span aria-hidden="true">〒</span>
              <h3>条件に一致するキーホルダーがありません</h3>
              <p>検索語や地域を変えて、別の旅程を探してみてください。</p>
              <button type="button" onClick={clearFilters}>
                すべての旅先を見る
              </button>
            </div>
          ) : (
            <div className="catalog-grid">
              {filteredItems.map((item) => {
                const itemState = collection[item.no] ?? {
                  owned: false,
                  wanted: false,
                };

                return (
                  <CatalogCard
                    key={item.no}
                    item={item}
                    state={itemState}
                    imageFailed={failedImages.has(item.no)}
                    onImageError={() =>
                      setFailedImages((current) => {
                        const next = new Set(current);
                        next.add(item.no);
                        return next;
                      })
                    }
                    onToggle={(field) =>
                      toggleCollectionState(item.no, field)
                    }
                  />
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer>
        <p>旅の記憶を、ひとつずつ。</p>
        <small>COLLECTION DATA STAYS IN YOUR BROWSER</small>
      </footer>
    </div>
  );
}
