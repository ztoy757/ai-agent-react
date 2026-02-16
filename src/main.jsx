/**
 * アプリのエントリポイント
 *
 * React で #root に App をマウントする。
 * StrictMode は開発時の二重レンダーなどで不具合を検出しやすくする。
 */

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
