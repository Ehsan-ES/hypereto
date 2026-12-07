import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import CmsApp from "./cms/CmsApp.jsx";
import "@fontsource-variable/vazirmatn";
import "./styles.css";
import "./theme.css";

const RootApp = window.location.pathname.startsWith("/cms") ? CmsApp : App;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RootApp />
  </React.StrictMode>,
);
