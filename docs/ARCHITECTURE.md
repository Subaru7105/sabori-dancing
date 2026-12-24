# アーキテクチャ

```
入力 (ui) ──press/release──▶ Session (app) ──▶ GameEngine (core + systems)
                                 │                     │
                                 │◀──── GameEvent ─────┘
              ┌──────────────────┼──────────────────┐
              ▼                  ▼                  ▼
        UiState → React     StageView/Cue → Phaser   AudioPort → Web Audio
```

- **GameEngine** は `update(秒)`、`press()`、`release()` だけで動く。乱数も外から渡せるため、テストで完全に再現できる。
- **systems** は上司の行動、ゲージ、スコア、足音の計算を一つずつ受け持つ。順序と状態遷移はエンジンが決める。
- **Session** だけが全員を知っている。`requestAnimationFrame` の経過時間をエンジンに渡し、イベントを音と演出に振り分ける。
- **描画** は `StageView` から姿勢と位置を毎フレーム計算する。描画側に独自の進行状態を持たせないので、一時停止しても仕事に戻ってもずれない。`StageCue` は一瞬の演出だけに使う。
- **音** はすべて合成で、音声ファイルを持たない。
- ドット絵もコードで生成し、社員、家具、背景を個別のテクスチャとして扱う。
- 日本語の文字はドット絵の解像度では潰れるため、キャンバスの上にHTMLとして重ねる。

## 公開

静的サイトなので、`npm run build` の `dist/` を置くだけで動く。Vercel は設定ファイルなしで認識する。
Xのカード画像 `public/ogp.png` は、Vercel が渡す `VERCEL_PROJECT_PRODUCTION_URL` があるビルドでだけHTMLに埋め込まれる。

## テスト用の入り口

開発サーバーでだけ `window.__session` に Session を公開する。ブラウザテストはこれで時間を進める。本番ビルドには含まれない。

描画だけを確かめるときは `/src/game/render/preview.html?slacking=1&level=6` を開く。
