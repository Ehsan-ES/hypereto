import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import CmsApp from "./cms/CmsApp.jsx";
import "@fontsource-variable/vazirmatn";
import "./styles.css";
import "./theme.css";

const RootApp = window.location.pathname.startsWith("/cms") ? CmsApp : App;

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <RootApp />
    </BrowserRouter>
  </React.StrictMode>,
);