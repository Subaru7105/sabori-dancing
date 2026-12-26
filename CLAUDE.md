# SABORI DANCING

上司が離席している間だけサボり、足音が聞こえたら「スンッ」と仕事に戻るブラウザゲーム。
最優先は「サボる → 足音に焦る → スンッと戻る」の体験。機能の数より、この流れの気持ちよさを取る。

## 構成

React（画面とUI）+ Phaser（オフィス描画）+ 依存ゼロのTypeScript（ゲームルール）。

| 場所 | 役割 |
|---|---|
| `src/config/balance.ts` | ゲームバランスの数値。ほかの場所に数値を直書きしない |
| `src/game/core` `src/game/systems` | ゲームルール。描画・音・ブラウザAPIに依存しない |
| `src/game/render` | Phaserによる描画。`StageSource` を読むだけ |
| `src/game/audio` | Web Audioによる音。`AudioPort` を実装するだけ |
| `src/game/core/types.ts` `src/game/contracts.ts` | 共通インターフェース |
| `src/app` | ルール・描画・音・入力をつなぐ進行役 |
| `src/ui` | タイトル、HUD、結果画面 |
| `tests/unit` `tests/e2e` | Vitest / Playwright |

依存方向は ESLint が検査する。違反したら、規則ではなく設計を直す。

## 検証

- `npm run verify`: Lint、型、単体テスト、ビルド、ブラウザテスト。機能を完成とする前に必ず通す
- `npm run verify:quick`: ブラウザテスト以外。作業中はこちら
- 見た目の変更は、スクリーンショットを撮って目でも確かめる

## ルール

- 操作は「押している間だけサボる」。切り替え式にしない
- 時間は秒で持ち、フレーム数で数えない
- 共通インターフェース、`src/app`、設定ファイルはメイン担当だけが変更する
- 同じファイルを複数のエージェントが同時に編集しない
- 不要なライブラリや、頼まれていない機能を足さない

## 参照

- 何を作るか: `docs/PRODUCT_SPEC.md`（原本は `spec.md`）
- どう組んであるか: `docs/ARCHITECTURE.md`
- どこまで進んだか: `docs/IMPLEMENTATION_PLAN.md`
- 完成の確認方法: `docs/QUALITY_CHECKLIST.md`
- なぜそうしたか: `docs/DECISIONS.md`
- ほかの開発でも使える学び: `docs/KNOWLEDGE.md`
