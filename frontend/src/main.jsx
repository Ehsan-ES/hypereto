import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import * as Sentry from "@sentry/react";
import App from "./App.jsx";
import CmsApp from "./cms/CmsApp.jsx";
import "@fontsource-variable/vazirmatn";
import "./styles.css";
import "./theme.css";
import "./home-v2.css";

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN?.trim();
if (SENTRY_DSN) {
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || "development",
    release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
    sendDefaultPii: false,
    tracesSampleRate: 0,
  });
}

const RootApp = window.location.pathname.startsWith("/cms") ? CmsApp : App;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Sentry.ErrorBoundary
      fallback={
        <div style={{ padding: 24, textAlign: "center", direction: "rtl" }}>
          خطایی رخ داد. لطفاً صفحه را بازخوانی کنید.
        </div>
      }
    >
      <BrowserRouter>
        <RootApp />
      </BrowserRouter>
    </Sentry.ErrorBoundary>
  </React.StrictMode>,
);