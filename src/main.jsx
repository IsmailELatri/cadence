import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/inter";
import "./styles/index.css";
import App from "./App";
import { AppStoreProvider } from "./store/AppStore";
import { UiProvider } from "./store/UiStore";
import { PwaProvider } from "./hooks/usePwa";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || undefined}>
      <AppStoreProvider>
        <PwaProvider>
          <UiProvider>
            <App />
          </UiProvider>
        </PwaProvider>
      </AppStoreProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
