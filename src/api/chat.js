/**
 * OpenAI API をバックエンド経由で呼び出すクライアント
 */
const API_BASE = "/api";

export async function sendMessage(messages) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `エラー: ${res.status}`);
  }

  return data.content;
}
