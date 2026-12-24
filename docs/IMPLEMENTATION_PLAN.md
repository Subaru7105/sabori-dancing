# 実装計画

## 分担

| 担当 | 編集してよい場所 |
|---|---|
| A ロジック | `src/game/core/`（`types.ts` を除く）、`src/game/systems/`、`tests/unit/logic/` |
| B ビジュアル | `src/game/render/` |
| C 音響 | `src/game/audio/`、`tests/unit/audio/` |
| メイン | 上記以外のすべて |

## 進捗

- [x] Phase 1 設計・開発環境: 調査、ハーネス、共通インターフェース
- [x] Phase 2 MVP: 操作、上司、足音、スコア、ゲージ、ゲームオーバー
- [x] Phase 3 演出: ダンス、ミラーボール、BGM、スンッ、異常化
- [ ] Phase 4 検証・改善
  - [x] 自動テスト、PCと擬似スマートフォンでの操作・表示確認
  - [ ] 音の試聴（足音、ドア、「スンッ」、BGM）
  - [ ] 実機のスマートフォン（とくに iOS Safari）
  - [ ] 人が遊んだうえでのバランス調整
- [ ] Phase 5 追加機能: 着手前に人間が優先順位を決める
