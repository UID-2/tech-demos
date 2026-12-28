import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import "@/components/tahoeui/styles.css"
import "./agent-bridge"
import App from "./App.tsx"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
