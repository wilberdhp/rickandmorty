// Punto de entrada de la aplicación: monta el componente App dentro del
// elemento #root de index.html. StrictMode activa comprobaciones extra de
// React en desarrollo para detectar problemas temprano.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
