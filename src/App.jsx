/**
 * メインのチャット画面コンポーネント
 *
 * - 左: セッション一覧（新規チャット・過去の会話）
 * - 右: 選択中セッションのメッセージ一覧と入力フォーム
 * - セッションとメッセージは localStorage に保存してリロード後も復元する
 */

import { useState, useRef, useEffect } from "react";
import { sendMessage } from "./api/chat";
import "./App.css";

/** localStorage にセッションを保存するときのキー */
const STORAGE_KEY = "chat-sessions";

/** localStorage からセッション一覧を読み込む。壊れていれば空オブジェクト */
function getStoredSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {};
}

/** セッション一覧を localStorage に書き込む */
function saveSessions(sessions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch (_) {}
}

/** 新規セッション用の一意な ID を生成する */
function newSessionId() {
  return `s-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** メッセージ履歴からセッションのタイトル用文字列を決める（先頭のユーザーメッセージの先頭 30 文字など） */
function sessionTitle(messages) {
  const first = messages.find((m) => m.role === "user");
  if (!first) return "新規チャット";
  const text = first.content.trim().slice(0, 30);
  return text ? `${text}${first.content.length > 30 ? "…" : ""}` : "新規チャット";
}

function App() {
  // セッション一覧（id -> { id, title, messages, updatedAt }）
  const [sessions, setSessions] = useState(getStoredSessions);
  // 現在表示しているセッションの ID（null のときは「未選択」）
  const [currentSessionId, setCurrentSessionId] = useState(null);
  // 入力欄の文字列
  const [input, setInput] = useState("");
  // 送信中かどうか（連打防止）
  const [loading, setLoading] = useState(false);
  // API エラー時に表示するメッセージ
  const [error, setError] = useState(null);
  // メッセージ欄の一番下へスクロールするための DOM 参照
  const messagesEndRef = useRef(null);

  // 現在のセッションとメッセージリスト（派生状態）
  const currentSession = currentSessionId ? sessions[currentSessionId] : null;
  const messages = currentSession?.messages ?? [];
  const sessionList = Object.values(sessions).sort(
    (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
  );

  // セッションが変わるたびに localStorage に保存
  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // メッセージや選択セッションが変わったら一番下までスクロール
  useEffect(() => {
    scrollToBottom();
  }, [messages, currentSessionId]);

  /** 「＋ 新規チャット」押下: 空のセッションを追加してそのセッションを表示 */
  const startNewSession = () => {
    const id = newSessionId();
    setSessions((prev) => ({
      ...prev,
      [id]: {
        id,
        title: "新規チャット",
        messages: [],
        updatedAt: Date.now(),
      },
    }));
    setCurrentSessionId(id);
    setError(null);
  };

  /** サイドバーでセッションをクリック: そのセッションを表示 */
  const selectSession = (id) => {
    setCurrentSessionId(id);
    setError(null);
  };

  /** 指定 ID のセッションを更新する（メッセージ追加などで使用） */
  const updateSession = (id, updater) => {
    setSessions((prev) => {
      const s = prev[id];
      if (!s) return prev;
      const next = updater(s);
      return {
        ...prev,
        [id]: { ...next, updatedAt: Date.now() },
      };
    });
  };

  /** フォーム送信: ユーザーメッセージを追加 → API 呼び出し → 応答を追加 */
  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    // 未選択なら新規セッションをひとつ作ってそれを選択
    const sid = currentSessionId || (() => {
      const id = newSessionId();
      setSessions((prev) => ({
        ...prev,
        [id]: {
          id,
          title: "新規チャット",
          messages: [],
          updatedAt: Date.now(),
        },
      }));
      setCurrentSessionId(id);
      return id;
    })();

    const userMessage = { role: "user", content: text };
    const newMessages = [...(sessions[sid]?.messages ?? []), userMessage];

    setSessions((prev) => ({
      ...prev,
      [sid]: {
        ...prev[sid],
        id: sid,
        title: prev[sid]?.messages?.length ? prev[sid].title : sessionTitle([userMessage]),
        messages: newMessages,
        updatedAt: Date.now(),
      },
    }));
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const history = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const { content, toolSteps } = await sendMessage(history);
      updateSession(sid, (s) => ({
        ...s,
        messages: [...s.messages, { role: "assistant", content, toolSteps }],
      }));
    } catch (err) {
      setError(err.message || "通信エラーが発生しました。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      {/* 左サイドバー: 新規チャットボタンとセッション一覧 */}
      <aside className="sidebar">
        <button type="button" className="sidebar-new" onClick={startNewSession}>
          ＋ 新規チャット
        </button>
        <nav className="session-list" aria-label="セッション一覧">
          {sessionList.length === 0 && (
            <p className="session-list-empty">セッションがありません</p>
          )}
          {sessionList.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`session-item ${currentSessionId === s.id ? "session-item-active" : ""}`}
              onClick={() => selectSession(s.id)}
            >
              <span className="session-item-title">{s.title}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* 右側: ヘッダー・メッセージ一覧・入力フォーム */}
      <div className="app-body">
        <header className="header">
          <h1>AI エージェント</h1>
          <p className="subtitle">Gemini API を使ったチャット</p>
        </header>

        <main className="main">
          <div className="messages">
            {messages.length === 0 && (
              <div className="empty-state">
                <p>メッセージを入力して送信すると、AI が返答します。</p>
                <p className="hint">例: 「今日の天気について教えて」</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`message ${
                  msg.role === "user" ? "message-user" : "message-assistant"
                }`}
              >
                <span className="message-role">
                  {msg.role === "user" ? "あなた" : "AI"}
                </span>
                {msg.role === "assistant" && msg.toolSteps?.length > 0 && (
                  <div className="tool-steps" aria-label="使用したツール">
                    <span className="tool-steps-label">使用したツール</span>
                    {msg.toolSteps.map((step, si) => (
                      <details key={si} className="tool-step">
                        <summary className="tool-step-summary">
                          <span className="tool-step-name">{step.name}</span>
                          {step.args?.path != null && (
                            <span className="tool-step-args">
                              path: {String(step.args.path)}
                            </span>
                          )}
                        </summary>
                        <pre className="tool-step-result">
                          {typeof step.result === "object"
                            ? JSON.stringify(step.result, null, 2)
                            : String(step.result)}
                        </pre>
                      </details>
                    ))}
                  </div>
                )}
                <div className="message-content">{msg.content}</div>
              </div>
            ))}
            {loading && (
              <div className="message message-assistant">
                <span className="message-role">AI</span>
                <div className="message-content typing">考え中...</div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}

          <form className="form" onSubmit={handleSubmit}>
            <input
              type="text"
              className="input"
              placeholder="メッセージを入力..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              autoFocus
            />
            <button type="submit" className="button" disabled={loading}>
              {loading ? "送信中..." : "送信"}
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}

export default App;
