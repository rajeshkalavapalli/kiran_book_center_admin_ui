import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

import "./index.css";
import App from "./App.jsx";
import theme from "./Theme/Theme.js";
import { ToastProvider } from "./components/Kit/Kit.jsx";

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <ToastProvider>
                <App />
            </ToastProvider>
        </ThemeProvider>
    </StrictMode>
);
