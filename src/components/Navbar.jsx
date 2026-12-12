// Navbar: barra de navegación global de la aplicación.
// - Siempre: logotipo, enlaces Home/Characters (NavLink con sección activa)
//   y botón de cambio de tema (ThemeContext).
// - Con sesión: nombre del usuario autenticado y cierre de sesión con
//   confirmación INLINE (nunca confirm() del navegador).
// - Sin sesión: enlaces Login y Register.
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { LogOut, Moon, Sun } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

// className dinámico de NavLink: añade la clase activa cuando la ruta coincide.
function navLinkClass({ isActive }) {
  return isActive ? 'nav-link nav-link--active' : 'nav-link'
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [confirmingLogout, setConfirmingLogout] = useState(false)

  // En tema oscuro se muestra el sol (invita a pasar al claro) y viceversa.
  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const themeLabel =
    theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'

  function handleConfirmLogout() {
    setConfirmingLogout(false)
    logout()
  }

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Link to="/" className="navbar__brand">
          <img src="/icon.png" width={30} height={30} />
          Rick and Morty Manager
        </Link>

        <nav className="navbar__links" aria-label="Navegación principal">
          {/* "end" evita que / se considere activa también en /characters */}
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/characters" className={navLinkClass}>
            Characters
          </NavLink>
        </nav>

        <div className="navbar__actions">
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
          >
            <ThemeIcon size={18} aria-hidden="true" />
          </button>

          {user ? (
            confirmingLogout ? (
              // Confirmación inline del cierre de sesión
              <>
                <span className="navbar__confirm">¿Cerrar sesión?</span>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  onClick={handleConfirmLogout}
                >
                  Sí, salir
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setConfirmingLogout(false)}
                >
                  Cancelar
                </button>
              </>
            ) : (
              <>
                <span className="navbar__user" title={user.email}>
                  {user.name}
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setConfirmingLogout(true)}
                  aria-label="Cerrar sesión"
                  title="Cerrar sesión"
                >
                  <LogOut size={18} aria-hidden="true" />
                </button>
              </>
            )
          ) : (
            <nav className="navbar__links" aria-label="Autenticación">
              <NavLink to="/login" className={navLinkClass}>
                Login
              </NavLink>
              <NavLink to="/register" className={navLinkClass}>
                Register
              </NavLink>
            </nav>
          )}
        </div>
      </div>
    </header>
  )
}
