import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthProvider } from "./context/AuthContext";
import { I18nProvider } from "./context/I18nContext";
import { ThemeProvider } from "./context/ThemeContext";
import RootRouter from "./RootRouter";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <I18nProvider>
        <ThemeProvider>
          <RootRouter />
        </ThemeProvider>
      </I18nProvider>
    </AuthProvider>
  </StrictMode>
);
