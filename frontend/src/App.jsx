import React from "react";
import CmsProvider from "./storefront/CmsProvider.jsx";
import StorefrontApp from "./storefront/StorefrontApp.jsx";

export default function App() {
  return (
    <CmsProvider>
      <StorefrontApp />
    </CmsProvider>
  );
}
