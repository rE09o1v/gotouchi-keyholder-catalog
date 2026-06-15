# Project Memory

## 現在の基準

- 2026-06-16時点のGoogle Sheetsスナップショット150件を使用する。
- 元シート: https://docs.google.com/spreadsheets/d/1ICLy83ukdC7gzwWEd_5QWmFY1UJKw9uw903gpW-g8eo/edit#gid=1443206332
- タブ / 範囲: `ちいかわ_うさぎ_ご当地キーホルダー一覧!A1:J151`
- データ版: `catalog-2026-06-16-v1`
- 構成: React + TypeScript + Viteの静的サイト。実行時Sheets接続とバックエンドはない。
- 利用者状態: `localStorage` v1。`datasetVersion` 不一致時は空状態へ戻す。
- 公開URL: https://re09o1v.github.io/gotouchi-keyholder-catalog/

## 採用済み判断

重要設計判断は `docs/decisions/0001-static-catalog-and-local-storage.md` を正とする。外部画像は単一ホスト、通信はCSPで制限し、`no-referrer` と `noindex` を維持する。

## 更新手順

1. 元シートの対象タブ `A1:J151` を取得し、ヘッダー1行とデータ150件、No. 1〜150を確認する。
2. カタログには都道府県/エリア、地域、デザイン、No.、キャラ、メモ、画像URLを反映する。画像表示列とシート上の所持・探索状態は取り込まない。
3. データ変更時は `DATASET_VERSION` を更新する。既存ローカル状態が初期化される影響を告知する。
4. 画像ドメインが変わる場合はCSPを同時更新し、参照元ポリシーと権利・可用性を再確認する。
5. `npm test`、`npm run typecheck`、`npm run build`、`npm audit` を順に実行する。
6. 公開URLで検索、絞り込み、状態保存・削除・復元、0件、画像失敗、レスポンシブ表示を確認する。
7. GitHub Pagesの固定URLを運用先とする。Preview URLや一時URLは検証専用とする。
8. 結果を `docs/runlogs/verification.md` に追記し、仕様変更は仕様書、重要判断変更は新規ADRへ記録する。

## 残存リスク

- 単一画像ホスト障害により画像が一括欠落する可能性がある。
- GitHub Pagesのカスタムドメインは未設定であり、リポジトリ名変更時はURLも変わる。
- 状態はブラウザローカルのみで、端末間同期・バックアップ・自動移行はない。
