import React from "react";
import ReactDOM from "react-dom/client";
// TDesign 全量样式（返工轮 1：v1 缺失导致整页渲染为无样式原生控件）
import "tdesign-react/es/style/index.css";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
