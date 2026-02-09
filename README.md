# AI エージェント（React + Gemini）

Google Gemini API を使ったチャット形式の AI エージェントです。React（Vite）でフロント、Node.js（Express）で API キーを保持したバックエンドを動かします。

## 必要なもの

- Node.js 20+
- [Gemini API キー](https://aistudio.google.com/app/apikey)（Google AI Studio で無料取得可能）

## セットアップ

1. 依存関係のインストール

```bash
npm install
```

2. 環境変数の設定

```bash
cp .env.example .env
```

`.env` を開き、`GEMINI_API_KEY` にあなたの API キーを設定してください。

## 起動

開発時はフロントとバックエンドを同時に起動します。

```bash
npm run dev
```

- フロント: http://localhost:5173
- API: http://localhost:3001

ブラウザで http://localhost:5173 を開き、メッセージを送信して AI と会話できます。

## スクリプト

| コマンド             | 説明                              |
| -------------------- | --------------------------------- |
| `npm run dev`        | フロント + API サーバーを同時起動 |
| `npm run dev:client` | Vite の開発サーバーのみ           |
| `npm run dev:server` | Express API サーバーのみ          |
| `npm run build`      | フロントをビルド                  |
| `npm run preview`    | ビルド結果をプレビュー            |

## 構成

- **フロント**: `src/` — React（Vite）、チャット UI
- **API**: `server/index.js` — Express、Gemini API のプロキシ（API キーはサーバー側のみ）

API キーはクライアントに渡さず、バックエンドでのみ使用しています。
