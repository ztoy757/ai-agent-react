/**
 * チャット API サーバー（Express）
 *
 * - POST /api/chat: チャット履歴を受け取り、Gemini で応答を生成する。
 * - ツール定義は MCP 仕様（name, description, inputSchema）で持ち、
 *   Gemini 呼び出し時に functionDeclarations 形式へ変換して渡す。
 */

import "dotenv/config";
import express from "express";
import {
  GoogleGenAI,
  createPartFromFunctionResponse,
  FunctionCallingConfigMode,
} from "@google/genai";
import cors from "cors";
import { mcpFileTools } from "./tools/declarations.js";
import { fileToolHandlers } from "./tools/fileTools.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

/**
 * 環境変数から Gemini API キーを読み、クライアントを返す。
 * キーが未設定の場合は null（リクエスト時にエラー応答する）。
 */
function getAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

/** モデルへのシステム指示（役割・ファイルツールの使い方） */
const SYSTEM_INSTRUCTION = `あなたは親切で正確なAIアシスタントです。ユーザーの質問に丁寧に答え、必要に応じて日本語で返答してください。
ファイルの読み書きや一覧取得が必要な場合は、read_file / write_file / list_directory / delete_file のツールを使ってください。パスはプロジェクトルートからの相対パスで指定します。`;

/**
 * MCP 形式のツール定義を Gemini の functionDeclarations に変換する。
 * MCP: { name, description, inputSchema }
 * Gemini: { name, description, parametersJsonSchema }（inputSchema をそのまま parametersJsonSchema に渡す）
 */
function mcpToolsToGeminiDeclarations(mcpTools) {
  return mcpTools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parametersJsonSchema: tool.inputSchema,
  }));
}

/** Gemini に渡すツール設定（MCP ツールを Gemini 用に変換したもの） */
const FILE_TOOLS = [
  {
    functionDeclarations: mcpToolsToGeminiDeclarations(mcpFileTools),
  },
];

/**
 * チャット履歴（user/assistant のメッセージ配列）を
 * Gemini の contents 形式（role + parts）に変換する。
 */
function toGeminiContents(messages) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

/**
 * MCP の tools/call 相当: ツール名と arguments で実装を実行し、結果を返す。
 * エラー時は { error: string } を返す。
 */
async function executeToolCall(name, args) {
  const handler = fileToolHandlers[name];
  if (!handler) return { error: `未知のツール: ${name}` };
  try {
    const result = await handler(args ?? {});
    return result;
  } catch (err) {
    return { error: err.message };
  }
}

/** POST /api/chat: チャットメッセージを受け取り、Gemini で応答（ツール呼び出しループ含む） */
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body;

  const ai = getAI();
  if (!ai) {
    return res.status(500).json({
      error:
        "GEMINI_API_KEY が設定されていません。.env ファイルを確認してください。",
    });
  }

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages は必須です。" });
  }

  try {
    let contents = toGeminiContents(messages);
    const config = {
      systemInstruction: SYSTEM_INSTRUCTION,
      tools: FILE_TOOLS,
      toolConfig: {
        functionCallingConfig: {
          mode: FunctionCallingConfigMode.AUTO,
        },
      },
    };

    let response;
    let round = 0;
    const maxRounds = 10;
    /** 利用したツールの履歴（画面表示用）。{ name, args, result } の配列 */
    const toolSteps = [];

    // モデルがツールを呼び出す限り、呼び出し→実行→結果を渡して再生成を繰り返す
    while (round < maxRounds) {
      response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config,
      });

      const functionCalls = response?.functionCalls;
      if (!functionCalls?.length) break;

      const rawContent = response.candidates?.[0]?.content;
      if (!rawContent) break;

      const modelContent = {
        role: "model",
        ...rawContent,
      };
      contents = [...contents, modelContent];

      const responseParts = [];
      for (const fc of functionCalls) {
        const id = fc.id ?? fc.name;
        const result = await executeToolCall(fc.name, fc.args);
        toolSteps.push({ name: fc.name, args: fc.args ?? {}, result });
        responseParts.push(
          createPartFromFunctionResponse(id, fc.name, { result })
        );
      }

      contents = [
        ...contents,
        {
          role: "user",
          parts: responseParts,
        },
      ];
      round++;
    }

    const reply = response?.text ?? "応答を生成できませんでした。";
    res.json({ content: reply, toolSteps });
  } catch (err) {
    console.error("Gemini API error:", err);
    const message =
      err?.message || err?.error?.message || "APIリクエストに失敗しました。";
    res.status(err?.status || 500).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`API サーバー: http://localhost:${PORT}`);
});
