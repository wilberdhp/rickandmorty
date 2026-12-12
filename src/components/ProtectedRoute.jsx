// Guardas de rutas de la aplicación (React Router), conectadas al contexto
// de autenticación (useAuth) como exige el proyecto.
//
// - ProtectedRoute (ruta de layout): protege las rutas privadas (/, /characters).
//   Si no hay sesión activa, redirige a /login.
// - PublicRoute (componente auxiliar, exportado con nombre): complemento para
//   las rutas públicas (/login, /register). Si YA hay sesión, redirige a /.
//
// Ambas usan <Navigate replace> para que la ruta visitada no quede en el
// historial: así el botón Atrás no permite volver a páginas privadas después
// de cerrar sesión.
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute() {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export function PublicRoute() {
  const { user } = useAuth()

  if (user) {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
