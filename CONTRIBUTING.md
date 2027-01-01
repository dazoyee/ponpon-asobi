# コントリビューションガイド

「ぽんぽんあそび」を手元で動かし、変更して公開するまでの手順です。
遊び方は [README.md](README.md) にあります。

## 開発環境の構築

Node.js が必要です。公開時に使う版は [deploy.yml](.github/workflows/deploy.yml) の `node-version` で決めています。

```sh
npm install
npx playwright install webkit chromium-headless-shell   # 画面のテストに使うブラウザ
```

開発サーバーは次のコマンドで起動します。

```sh
npm run dev
```

## ビルドとテスト

```sh
npm test           # 単体テスト
npm run build      # 型検査とビルド
npm run test:e2e   # ビルドした成果物に対する画面のテスト
```

画面のテストは `dist/` を配信して行うので、先に `npm run build` を実行してください。

1 つのファイルだけを試すときは、次のようにします。

```sh
npx vitest run tests/unit/art.test.ts
npx playwright test tests/e2e/play.spec.ts
```

## 構成

| 場所 | 内容 |
|---|---|
| `src/games/` | 遊びごとの画面と操作 |
| `src/art/` | 動物・食べ物・乗り物などの SVG の絵と名前 |
| `src/lib/` | 音・読み上げ・遊んだ記録・自動更新などの共通の処理 |
| `src/parent.ts`・`src/plays-panel.ts` | 保護者向けの画面 |
| `tests/unit/`・`tests/e2e/` | 単体テストと画面のテスト |

### 遊びを増やす

1. `src/games/` に遊びを作り、`src/games/index.ts` の `games` に足す。最初の画面に並ぶ順になる
2. `tests/e2e/play.spec.ts` の `GAMES` に足し、遊びのテストを書く
3. README の「遊べるもの」の表に足す

### アイコンを作り直す

`public/logo.svg` を変えたときは、次のコマンドで `public/` のアイコンを作り直します。

```sh
npm run generate:icons
```

## 遊んだ記録から、次に直すところを決める

保護者向けの画面から書き出した CSV（列の意味は README の「遊んだ記録」）を見て、たとえば次のように見当を付けます。

| 記録の傾向 | 見直すところ |
|---|---|
| 回数が少ない | 最初の画面の絵と並び順 |
| 回数は多いが、すぐやめた回も多い | 開いた直後の反応 |
| たくさん触っているのに、できた回が少ない | 難しさと、できるまでの長さ |
| 1 回の時間が長い | 似た遊びを増やす候補 |

## コミットメッセージ

[Conventional Commits](https://www.conventionalcommits.org/ja/) に従い、概要は日本語で書きます。

```
fix: 戻る途中のピースをつかみ直すと指についてこない不具合を修正
```

## ブランチと公開の流れ

1. `main` の上で直接コミットする
2. 上の「ビルドとテスト」をすべて通す
3. `main` に push すると、GitHub Actions が同じテストをしてから GitHub Pages に公開する

テストが通らないと公開されません。

外部からの変更は、fork して PR を出してください。PR ではテストが自動で走らないので、出す前に手元で通してください。
