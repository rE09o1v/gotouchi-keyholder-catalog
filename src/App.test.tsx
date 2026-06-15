import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import type { CatalogItem } from './domain/catalog';
import { COLLECTION_STORAGE_KEY } from './storage/collectionState';

const ITEMS = [
  {
    no: 1,
    prefecture: '東京',
    region: '関東',
    design: 'TOKYO Tower',
    character: 'うさぎ',
    note: '',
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
    note: '',
    imageUrl: 'https://example.com/3.jpg',
  },
] satisfies CatalogItem[];

const DATASET_VERSION = 'test-dataset-v1';

function renderApp(storage: Storage | null = localStorage) {
  return render(
    <App
      items={ITEMS}
      storage={storage}
      datasetVersion={DATASET_VERSION}
    />,
  );
}

function getCard(no: number, design: string) {
  return screen.getByRole('article', {
    name: `No. ${no} ${design}`,
  });
}

describe('App', () => {
  it('renders accessible filters, summaries, cards, images, and toggles', () => {
    renderApp();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /ご当地キーホルダー/,
      }),
    ).toBeVisible();
    expect(screen.getByRole('searchbox', { name: '検索' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: '地域' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: '都道府県' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: '状態' })).toBeVisible();
    expect(screen.getByText(/全件\s*3/)).toBeVisible();
    expect(screen.getByText(/持ってる\s*0/)).toBeVisible();
    expect(screen.getByText(/探してる\s*0/)).toBeVisible();

    const card = getCard(1, 'TOKYO Tower');
    expect(
      within(card).getByRole('img', {
        name: 'TOKYO Towerのキーホルダー',
      }),
    ).toBeVisible();
    expect(
      within(card).getByRole('checkbox', { name: 'No. 1 持ってる' }),
    ).not.toBeChecked();
    expect(
      within(card).getByRole('checkbox', { name: 'No. 1 探してる' }),
    ).not.toBeChecked();
  });

  it('updates and persists owned and wanted independently', async () => {
    const user = userEvent.setup();
    renderApp();
    const card = getCard(1, 'TOKYO Tower');
    const owned = within(card).getByRole('checkbox', {
      name: 'No. 1 持ってる',
    });
    const wanted = within(card).getByRole('checkbox', {
      name: 'No. 1 探してる',
    });

    await user.click(owned);
    expect(owned).toBeChecked();
    expect(wanted).not.toBeChecked();

    await user.click(wanted);
    expect(owned).toBeChecked();
    expect(wanted).toBeChecked();
    expect(JSON.parse(localStorage.getItem(COLLECTION_STORAGE_KEY) ?? '')).toEqual(
      {
        version: 1,
        datasetVersion: DATASET_VERSION,
        items: {
          1: { owned: true, wanted: true },
        },
      },
    );
  });

  it('loads persisted state on startup', () => {
    localStorage.setItem(
      COLLECTION_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        datasetVersion: DATASET_VERSION,
        items: {
          2: { owned: false, wanted: true },
        },
      }),
    );

    renderApp();

    expect(
      within(getCard(2, '横浜')).getByRole('checkbox', {
        name: 'No. 2 探してる',
      }),
    ).toBeChecked();
  });

  it('renders safely with corrupted persisted state', () => {
    localStorage.setItem(COLLECTION_STORAGE_KEY, '{broken');

    expect(() => renderApp()).not.toThrow();
    expect(getCard(1, 'TOKYO Tower')).toBeVisible();
    expect(screen.getByText(/持ってる\s*0/)).toBeVisible();
  });

  it('applies query, region, prefecture, and status filters with AND', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      within(getCard(1, 'TOKYO Tower')).getByRole('checkbox', {
        name: 'No. 1 持ってる',
      }),
    );
    await user.type(screen.getByRole('searchbox', { name: '検索' }), 'ｔｏｋｙｏ');
    await user.selectOptions(
      screen.getByRole('combobox', { name: '地域' }),
      '関東',
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: '都道府県' }),
      '東京',
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: '状態' }),
      'owned',
    );

    expect(getCard(1, 'TOKYO Tower')).toBeVisible();
    expect(screen.queryByRole('article', { name: 'No. 2 横浜' })).toBeNull();
    expect(screen.queryByRole('article', { name: 'No. 3 たこ焼き' })).toBeNull();
  });

  it('clears filters without deleting collection state', async () => {
    const user = userEvent.setup();
    renderApp();
    const owned = within(getCard(1, 'TOKYO Tower')).getByRole('checkbox', {
      name: 'No. 1 持ってる',
    });

    await user.click(owned);
    await user.type(
      screen.getByRole('searchbox', { name: '検索' }),
      'no results',
    );
    await user.click(
      screen.getByRole('button', { name: 'フィルターをクリア' }),
    );

    expect(screen.getByRole('searchbox', { name: '検索' })).toHaveValue('');
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(
      within(getCard(1, 'TOKYO Tower')).getByRole('checkbox', {
        name: 'No. 1 持ってる',
      }),
    ).toBeChecked();
    expect(localStorage.getItem(COLLECTION_STORAGE_KEY)).not.toBeNull();
  });

  it('deletes collection state without resetting active filters', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      within(getCard(1, 'TOKYO Tower')).getByRole('checkbox', {
        name: 'No. 1 持ってる',
      }),
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: '地域' }),
      '関東',
    );
    await user.click(screen.getByRole('button', { name: '記録を削除' }));

    expect(screen.getByRole('combobox', { name: '地域' })).toHaveValue('関東');
    expect(
      within(getCard(1, 'TOKYO Tower')).getByRole('checkbox', {
        name: 'No. 1 持ってる',
      }),
    ).not.toBeChecked();
    expect(localStorage.getItem(COLLECTION_STORAGE_KEY)).toBeNull();
  });

  it('restores the collection after deletion and persists the restored state', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      within(getCard(1, 'TOKYO Tower')).getByRole('checkbox', {
        name: 'No. 1 持ってる',
      }),
    );
    await user.click(screen.getByRole('button', { name: '記録を削除' }));

    expect(
      within(getCard(1, 'TOKYO Tower')).getByRole('checkbox', {
        name: 'No. 1 持ってる',
      }),
    ).not.toBeChecked();

    await user.click(screen.getByRole('button', { name: '元に戻す' }));

    expect(
      within(getCard(1, 'TOKYO Tower')).getByRole('checkbox', {
        name: 'No. 1 持ってる',
      }),
    ).toBeChecked();
    expect(JSON.parse(localStorage.getItem(COLLECTION_STORAGE_KEY) ?? '')).toEqual(
      {
        version: 1,
        datasetVersion: DATASET_VERSION,
        items: {
          1: { owned: true, wanted: false },
        },
      },
    );
  });

  it('announces when collection state cannot be saved', async () => {
    const user = userEvent.setup();
    const failingStorage = {
      length: 0,
      clear: vi.fn(),
      getItem: vi.fn(() => null),
      key: vi.fn(() => null),
      removeItem: vi.fn(),
      setItem: vi.fn(() => {
        throw new DOMException('quota exceeded', 'QuotaExceededError');
      }),
    } satisfies Storage;
    renderApp(failingStorage);

    await user.click(
      within(getCard(1, 'TOKYO Tower')).getByRole('checkbox', {
        name: 'No. 1 持ってる',
      }),
    );

    expect(await screen.findByText('保存できません')).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });

  it('announces an empty state when no cards match', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.type(
      screen.getByRole('searchbox', { name: '検索' }),
      '存在しないデザイン',
    );

    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(screen.getByRole('status')).toHaveTextContent(
      '条件に一致するキーホルダーがありません',
    );
  });

  it('shows an accessible fallback when an image fails to load', () => {
    renderApp();
    const card = getCard(1, 'TOKYO Tower');
    const image = within(card).getByRole('img', {
      name: 'TOKYO Towerのキーホルダー',
    });

    fireEvent.error(image);

    expect(within(card).getByText('画像を表示できません')).toBeVisible();
  });
});
