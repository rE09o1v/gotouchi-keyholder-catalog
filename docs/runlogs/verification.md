# 検証記録

- 対象: ご当地キーホルダーカタログ
- 実施日: 2026-06-16
- データ: `catalog-2026-06-16-v1`、150件
- 公開URL: https://re09o1v.github.io/gotouchi-keyholder-catalog/
- 記録者: scribe

## SDD+TDDゲート結果

| ゲート | 結果 | 記録 |
| --- | --- | --- |
| Red | 想定どおり失敗 | 4 test suiteが対象module missingで失敗 |
| Green | PASS | 36 tests passed |
| Inspector | PASS | AC/EC、保存境界、数値決定論を確認 |
| Regression | PASS | 40 tests passed |
| Typecheck | PASS | TypeScriptエラーなし |
| Build | PASS | Vite本番ビルド成功 |
| Audit | PASS | 依存脆弱性監査成功 |
| risk_hunter Pass-2 | PASS（残存リスクあり） | 高重大度の未解決なし |
| GitHub Pages | PASS | `gh-pages` branch rootから配信、Pages status `built` |

## 確認事項

- `A1:J151` の150件を固定スナップショット化した。
- `localStorage` v1形式と `datasetVersion` 不一致時の安全な初期化を確認した。
- 所持・探索の独立状態、AND絞り込み、整数集計の決定論を確認した。
- CSPは画像を `https://kusamushirikenntei.com` に限定する。
- `no-referrer` と `noindex` をHTML、配信ヘッダー、`robots.txt` で確認した。
- 公開URLでHTML 200、JS/CSS/favicon/robots.txt 200を確認した。
- Playwrightで公開URLを開き、title、150件表示、検索・状態UI、No. 001からNo. 150までのカード描画を確認した。

## 残存リスク

- 中: 全画像が単一外部ホストに依存し、停止、URL変更、直リンク制限で画像が欠落し得る。UIの代替表示で機能停止を避ける。
- 低: GitHub Pagesのカスタムドメインは未設定であり、リポジトリ名変更時はURLも変わる。

## 備考

本書は各エージェントが実施したゲート結果をscribeが正式記録として集約したものであり、scribe工程ではアプリケーションファイルを変更していない。
