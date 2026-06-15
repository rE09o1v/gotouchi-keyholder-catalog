# ご当地キーホルダーカタログ テスト計画

## 品質ゲート

SDD+TDDの順序を `planner → risk_hunter Pass-1 → test_author → runner Red → implementer → runner Green → inspector → refactorer → runner Regression → risk_hunter Pass-2 → scribe` とする。

JS/TSの必須ゲートは `npm test` と `npm run typecheck`。リリース確認として `npm run build`、`npm audit`、公開URLのスモーク確認を行う。

## テスト範囲

| 分類 | 主な確認 |
| --- | --- |
| データ | 150件、No. 1〜150、列マッピング、空欄保持、`datasetVersion` |
| ドメイン | NFKC検索、AND絞り込み、所持・探索の独立性、整数集計 |
| 保存 | v1形式、データ版一致、破損・未知版・API例外、対象キーのみ削除 |
| UI | ラベル、カード、画像、状態更新・復元、解除・削除・復元、0件、画像失敗、保存失敗 |
| セキュリティ | CSP、単一画像ホスト、`no-referrer`、`noindex`、秘密情報なし |
| ビルド | TypeScript型検査、Vite本番ビルド、依存脆弱性監査 |

## AC/EC対応

- ACは仕様書の全10項目を自動テストまたは公開URLスモークで確認する。
- ECは空欄行、複合フィルター不一致、両状態選択、保存破損、版不一致、Storage例外、0件、画像失敗を確認する。
- フィルター解除と収集状態削除が互いの状態を変更しないことを回帰対象とする。

## 数値決定論

- データ件数は150、識別子は連番1〜150で固定する。
- 集計はboolean状態に基づく整数加算のみとし、浮動小数計算を使用しない。
- テストでは固定データ、固定 `datasetVersion`、制御可能なStorageを注入する。
- 乱数、現在時刻、テスト実行順に依存しない。

## 合格条件

- 全テスト成功、型エラー0、ビルド成功、監査成功。
- 高重大度の未解決指摘なし。
- 公開URLで主要操作、レスポンシブ表示、画像失敗時の代替表示を確認済み。
- 残存リスクが検証記録と `docs/memory.md` に明記されている。
