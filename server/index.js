import "dotenv/config";
import express from "express";
import { GoogleGenAI } from "@google/genai";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

function getAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

const SYSTEM_INSTRUCTION =
  "あなたは親切で正確なAIアシスタントです。ユーザーの質問に丁寧に答え、必要に応じて日本語で返答してください。";

function toGeminiContents(messages) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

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
    const contents = toGeminiContents(messages);
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    const reply = response?.text ?? "応答を生成できませんでした。";
    res.json({ content: reply });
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
