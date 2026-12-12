// Login: página pública de inicio de sesión (ruta /login).
// - Valida los campos obligatorios y muestra los errores bajo cada campo
//   (nunca alert()).
// - Delega en AuthContext (login): si las credenciales no coinciden muestra
//   un mensaje genérico que no revela cuál de las dos falló.
// - Éxito: notificación (react-hot-toast), sesión guardada por AuthContext y
//   redirección a Home con replace (no deja /login en el historial).
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function validate() {
    const nextErrors = {}

    if (!form.email.trim()) {
      nextErrors.email = 'El correo es obligatorio'
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Introduce un correo electrónico válido'
    }

    if (!form.password) {
      nextErrors.password = 'La contraseña es obligatoria'
    }

    return nextErrors
  }

  function handleSubmit(event) {
    event.preventDefault()

    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const result = login(form.email, form.password)
    if (!result.ok) {
      // Error del formulario completo (credenciales inválidas)
      setErrors({ form: result.error })
      return
    }

    toast.success(`¡Bienvenido, ${result.user.name}!`)
    navigate('/', { replace: true })
  }

  return (
    <section className="page">
      <div className="container">
        <form className="auth-card card" onSubmit={handleSubmit} noValidate>
          <h1 className="auth-card__title">Iniciar sesión</h1>
          <p className="auth-card__text">
            Accede para gestionar tu colección de personajes.
          </p>

          <div className="field">
            <label className="field__label" htmlFor="login-email">
              Correo electrónico
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              className="input"
              placeholder="tu@correo.com"
              autoComplete="email"
              value={form.email}
              onChange={updateField}
            />
            {errors.email && <p className="field__error">{errors.email}</p>}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="login-password">
              Contraseña
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              className="input"
              placeholder="Tu contraseña"
              autoComplete="current-password"
              value={form.password}
              onChange={updateField}
            />
            {errors.password && (
              <p className="field__error">{errors.password}</p>
            )}
          </div>

          {errors.form && (
            <p className="form-error" role="alert">
              {errors.form}
            </p>
          )}

          <button type="submit" className="btn btn--block">
            Entrar
          </button>

          <p className="auth-card__footer">
            ¿No tienes cuenta? <Link to="/register">Regístrate</Link>
          </p>
        </form>
      </div>
    </section>
  )
}
