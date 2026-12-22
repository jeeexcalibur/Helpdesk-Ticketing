import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './app/App.jsx'
import { siapkanGerakan } from './app/gerakan.js'
import { daftarkanPekerja } from './app/versi.js'
import './styles/font.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/app.css'

siapkanGerakan()
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
daftarkanPekerja()
