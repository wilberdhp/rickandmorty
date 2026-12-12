// AuthContext: contexto global de autenticación (React Context API).
// - Estado `user` (sesión activa) y funciones register(), login() y logout().
// - Los usuarios registrados se guardan en localStorage (clave rmm:users,
//   via storage.js) y la sesión activa en rmm:session.
// - La sesión solo contiene los datos públicos del usuario (NUNCA la
//   contraseña): para verlos busca publicUser() más abajo.
//
// NOTA DE SEGURIDAD (didáctica): este sistema almacena usuarios y contraseñas
// en localStorage y es EXCLUSIVAMENTE para fines académicos. Una aplicación
// real NUNCA debe guardar contraseñas en texto plano ni gestionar
// credenciales en el cliente: eso corresponde a un backend con hash de
// contraseñas y tokens. El proyecto lo implementa así porque el alcance
// académico lo exige.
import { createContext, useContext, useMemo, useState } from 'react'
import {
  clearSession,
  generateId,
  getRegisteredUsers,
  getSession,
  saveRegisteredUsers,
  saveSession,
} from '../services/storage'

const AuthContext = createContext(null)

// Perfil público de un usuario: los únicos datos que pueden vivir en la
// sesión activa (la contraseña solo existe en la lista de registrados).
function publicUser({ id, name, email }) {
  return { id, name, email }
}

export function AuthProvider({ children }) {
  // La sesión se restaura en el primer render (queda persistida de la vez
  // anterior; por eso recargar la página mantiene la sesión abierta).
  const [user, setUser] = useState(() => getSession())

  const value = useMemo(
    () => ({
      user,

      // Registra un usuario nuevo y le ABRE LA SESIÓN automáticamente
      // (corrección del bug 1): tras crear la cuenta, el usuario entra
      // directamente en la aplicación sin pasar por /login. La página
      // Register hace las validaciones de formato; aquí solo se comprueba el
      // duplicado porque la lista de usuarios vive en este contexto.
      // Devuelve { ok: true, user } o { ok: false, error } (sin alert()).
      register({ name, email, password }) {
        const users = getRegisteredUsers()
        const emailNormalized = email.trim().toLowerCase()

        const exists = users.some(
          (existing) => existing.email === emailNormalized,
        )
        if (exists) {
          return {
            ok: false,
            error: 'Este correo ya está registrado. Inicia sesión.',
          }
        }

        // generateId() con respaldo: en contextos no seguros (IP de red
        // local) crypto.randomUUID() no existe y el id saldría null/undefined.
        const newUser = {
          id: generateId(),
          name: name.trim(),
          email: emailNormalized,
          password,
        }

        saveRegisteredUsers([...users, newUser])

        // Sesión automática con los datos públicos (NUNCA la contraseña)
        const session = publicUser(newUser)
        saveSession(session)
        setUser(session)

        return { ok: true, user: session }
      },

      // Valida las credenciales contra los usuarios registrados y abre la
      // sesión. Mensaje genérico cuando falla: no revela si lo incorrecto es
      // el correo o la contraseña.
      login(email, password) {
        const users = getRegisteredUsers()
        const found = users.find(
          (existing) => existing.email === email.trim().toLowerCase(),
        )

        if (!found || found.password !== password) {
          return { ok: false, error: 'Correo o contraseña incorrectos' }
        }

        const session = publicUser(found)
        saveSession(session)
        setUser(session)
        return { ok: true, user: session }
      },

      // Cierra la sesión: borra rmm:session y vacía el estado. Las rutas
      // privadas se redirigen solas (ProtectedRoute) con replace, así el
      // botón Atrás no permite volver a la página privada.
      logout() {
        clearSession()
        setUser(null)
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Hook de consumo de la autenticación. Se mantiene junto al provider porque
// es la API de consumo de ESTE contexto (patrón estándar de los contextos de
// React); la regla react-refresh/only-export-components es una limitación del
// fast-refresh en desarrollo y se desactiva solo para este export.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>')
  }
  return context
}
