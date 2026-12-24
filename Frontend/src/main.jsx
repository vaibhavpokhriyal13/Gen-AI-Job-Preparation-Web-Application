import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "@fontsource/young-serif/400.css"
import "@fontsource-variable/instrument-sans/wght.css"
import App from './App.jsx'
import "./style.scss"

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
