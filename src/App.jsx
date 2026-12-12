// App: componente raíz de la aplicación.
// - ThemeProvider (Etapa 4): provee el tema claro/oscuro a toda la app.
// - AuthProvider (Etapa 5): provee el estado de sesión (user) y las funciones
//   register/login/logout a toda la app.
// - Toaster (react-hot-toast): notificaciones de éxito/error, con estilo
//   conectado a las variables CSS para respetar el tema activo.
// - Enrutador (React Router):
//   - Públicas: /login y /register (solo accesibles sin sesión; con sesión
//     activa PublicRoute redirige a /).
//   - Privadas: / y /characters (ProtectedRoute redirige a /login si no hay
//     sesión).
//   - Cualquier ruta desconocida redirige a /.
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute, { PublicRoute } from './components/ProtectedRoute.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Characters from './pages/Characters.jsx'

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="app-shell">
            <Navbar />

            <main>
              <Routes>
                {/* Rutas públicas */}
                <Route element={<PublicRoute />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                </Route>

                {/* Rutas privadas */}
                <Route element={<ProtectedRoute />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/characters" element={<Characters />} />
                </Route>

                {/* Ruta inexistente: de vuelta al inicio */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </div>
        </BrowserRouter>

        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--surface)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
            },
          }}
        />
      </AuthProvider>
    </ThemeProvider>
  )
}
