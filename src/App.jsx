import { useState, useRef, useEffect } from "react";
import { sendMessage } from "./api/chat";
import "./App.css";

const STORAGE_KEY = "chat-sessions";

function getStoredSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return {};
}

function saveSessions(sessions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch (_) {}
}

function newSessionId() {
  return `s-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function sessionTitle(messages) {
  const first = messages.find((m) => m.role === "user");
  if (!first) return "新規チャット";
  const text = first.content.trim().slice(0, 30);
  return text ? `${text}${first.content.length > 30 ? "…" : ""}` : "新規チャット";
}

function App() {
  const [sessions, setSessions] = useState(getStoredSessions);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);

  const currentSession = currentSessionId ? sessions[currentSessionId] : null;
  const messages = currentSession?.messages ?? [];
  const sessionList = Object.values(sessions).sort(
    (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
  );

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, currentSessionId]);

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

  const selectSession = (id) => {
    setCurrentSessionId(id);
    setError(null);
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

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
      const content = await sendMessage(history);
      updateSession(sid, (s) => ({
        ...s,
        messages: [...s.messages, { role: "assistant", content }],
      }));
    } catch (err) {
      setError(err.message || "通信エラーが発生しました。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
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
