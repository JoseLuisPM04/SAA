import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import * as Sentry from "@sentry/react";
import App from "./App.jsx";
import { AuthProvider } from "./auth.jsx";
import "./index.css";

const dsn = import.meta.env.VITE_SENTRY_DSN;

// Un DSN valido tiene la forma https://<clave>@<host>/<proyecto>.
const validDsn =
  typeof dsn === "string" && /^https?:\/\/[^@\s]+@[^/\s]+\/\d+\/?$/.test(dsn);

// Solo inicializamos Sentry con un DSN valido (evita endpoints OTLP u otros).
if (validDsn) {
  Sentry.init({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || "development",
    tracesSampleRate: 0.1,
  });
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
