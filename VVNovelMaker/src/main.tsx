import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import StandalonePlayer from "./StandalonePlayer";
import "./styles.css";

const playerParam = new URLSearchParams(window.location.search).get("player");
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>{playerParam !== null ? <StandalonePlayer projectId={playerParam === "import" ? undefined : playerParam} /> : <App />}</React.StrictMode>
);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch(error => console.error("VNovel Maker offline support could not be enabled:", error));
  });
}
