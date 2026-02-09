# Dev Container: AI Agent (React + Vite)

この Dev Container は **React + Vite + Gemini API** を使った AI エージェント開発用です。  
Node.js 22 のイメージで、ポート 5173（Vite）と 3001（API）を転送します。

## GEMINI_API_KEY の設定（devcontainer 内で利用するには）

次のいずれかの方法で API キーを設定できます。

### 方法 1: ホストの環境変数を使う（推奨）

`devcontainer.json` の `remoteEnv` で、ホストの `GEMINI_API_KEY` をコンテナに渡しています。

- ホスト（WSL / macOS / Windows）で `GEMINI_API_KEY` を環境変数に設定しておく。
- 例（WSL・Linux）: `~/.bashrc` に `export GEMINI_API_KEY=your-key` を追加し、ターミナルを開き直す。
- Cursor / VS Code をその環境で起動してから Dev Container を開くと、コンテナ内の `process.env.GEMINI_API_KEY` に渡ります。

### 方法 2: プロジェクトルートの .env

コンテナ内でプロジェクトルートに `.env` を作成し、次を記入してください。

```bash
GEMINI_API_KEY=your-api-key-here
```

[Google AI Studio](https://aistudio.google.com/app/apikey) でキーを取得できます。  
`npm run dev` で起動する API サーバーは `dotenv` でこの `.env` を読み込みます。  
※ `.env` は `.gitignore` に含まれるため、コミットされません。

### 方法 3: .devcontainer/.env に置いて手動でコピー

キーを `.devcontainer/` 配下だけに置きたい場合は、`.devcontainer/.env.example` をコピーして `.devcontainer/.env` を作成し、キーを記入します。  
コンテナ内で、プロジェクトルートの `.env` に反映するには手動でコピーしてください。

```bash
cp .devcontainer/.env .env
```

※ `.devcontainer/.env` も `.gitignore` に含まれています。

---

## 起動後の開発フロー

1. コンテナ内で `npm install`（初回のみ）
2. `npm run dev` でフロント（http://localhost:5173）と API（http://localhost:3001）を起動
3. ブラウザで http://localhost:5173 を開き、チャットで AI と会話

API キーはクライアントに渡さず、バックエンド（`server/index.js`）でのみ使用されます。
