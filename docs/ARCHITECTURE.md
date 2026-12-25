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
- スマートフォンが WebGL を打ち切って戻さないときは、`createStage` が絵だけを作り直す。
- **足音**は、予告が始まる瞬間に決まる。エンジンが `Tempo`（曲の速さと、いま何拍目か）を尋ね、型を秒に直した `Warning` を作る。上司が7回戻るまでは拍を使わず、普通に歩く `planWalk` で作る。音は1歩ずつではなく、その場で全部を音の時計に予約するので、描画が遅れてもずれない。
- **音** はすべて合成で、音声ファイルを持たない。
- ドット絵もコードで生成し、社員、家具、背景を個別のテクスチャとして扱う。
- **舞台**（オフィス、教室）は `sets.ts` が絵と席や家具の配置を、`themes.ts` が言葉を差し替える。`npm run dev` 中は `/src/game/render/preview.html?theme=classroom` で絵だけを眺められる。
- **言葉**は日本語と英語の組で持つ。画面の文言は `src/ui/text.ts`、舞台で変わる言葉は `themes.ts`、曲名は `tracks.ts`、称号は `titles.ts`。片方の言語だけに足すと型検査で失敗する。今の言語は `UiState.lang` にあり、画面の部品は `useText()` で受け取る。ルール、描画、音は言葉を持たない。
- **廊下の小窓**は Phaser を使わず、同じ `StageView` から `hallway.ts` が別の小さなキャンバスに描く。
- 日本語の文字はドット絵の解像度では潰れるため、キャンバスの上にHTMLとして重ねる。

## ランキング

ブラウザから Supabase の関数を直接呼ぶ。自前のサーバーはない。定義は `supabase/migrations/`。

- 開始時に `start_run` がサーバー側の時刻を控え、送信時に `submit_score` が、経過時間で取り得る最高得点と比べる（時間の長さそのものに上限はない）。1回のプレイで送れるのは一度だけ。
- 表は非公開の `ranking` スキーマにあり、外から使えるのは名指しで許可した関数だけ。
- 最高得点の式は `balance.ts` の写しなので、得点やレベルを変えたらSQLも直す。ずれると `tests/unit/ranking/sql.test.ts` が失敗する。
- 通信の失敗は `Ranking` と画面の中で閉じ、ゲームの進行には伝えない。
- 接続先は `SUPABASE_URL` と `SUPABASE_PUBLISHABLE_KEY`（`.env.example`）。公開してよい値で、ビルド時に埋め込まれる。

不適切な名前があれば、Supabase の Table Editor で `ranking.scores` の該当行を消す。

## 統計

- ページを開いたときと遊び始めたときに、ランキングと同じ匿名の値で `record_activity` を呼ぶ。DBには「誰が、どの日に、何回遊んだか」だけが残る。
- 画面は `admin.html` と `src/admin/`。ゲーム本体とは別の入り口で、ゲームからはリンクしない。
- `get_stats` は管理キーがないと何も返さない。キーは `20261224010000_stats.sql` の実行時に表示され、DBにはハッシュだけが残る。なくしたら、Supabase の SQL Editor で `select ranking.reset_admin_key();` を実行して作り直す。
- 自動操作のブラウザは数えない。誰でも送れる記録なので、悪意のある水増しまでは防げない。

## 公開

静的サイトなので、`npm run build` の `dist/` を置くだけで動く。Vercel では `vercel.json` で `assets/` だけを長くキャッシュさせる（名前に内容の印が付くため）。公開すると前回のファイルは消えるので、古いページを開いたままの人は404になる。`index.html` の小さなスクリプトがそれを見つけて取り直す。
Xのカード画像 `public/ogp.png` は、Vercel が渡す `VERCEL_PROJECT_PRODUCTION_URL` があるビルドでだけHTMLに埋め込まれる。

## テスト用の入り口

開発サーバーでだけ `window.__session` に Session を公開する。ブラウザテストはこれで時間を進める。本番ビルドには含まれない。

描画だけを確かめるときは `/src/game/render/preview.html?slacking=1&party=8` を開く。
