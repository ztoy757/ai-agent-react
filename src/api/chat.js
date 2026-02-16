/**
 * チャット API クライアント
 *
 * バックエンドの /api/chat に POST でメッセージ履歴を送り、
 * 応答テキスト（content）を受け取る。API キーはサーバー側でのみ使用される。
 */

const API_BASE = "/api";

/**
 * チャット履歴を送信し、AI の応答とツール利用履歴を返す。
 * @param {Array<{ role: 'user' | 'assistant', content: string }>} messages - 会話履歴
 * @returns {Promise<{ content: string, toolSteps?: Array<{ name: string, args: object, result: object }> }>} 応答の content とツール利用履歴
 * @throws {Error} 通信エラーや API エラー時
 */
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

  return { content: data.content, toolSteps: data.toolSteps ?? [] };
}
