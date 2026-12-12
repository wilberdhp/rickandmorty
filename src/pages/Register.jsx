// Register: página pública de registro (ruta /register).
// Validaciones exigidas, con mensajes claros bajo cada campo (sin alert()):
// - Todos los campos obligatorios.
// - Formato de correo electrónico válido.
// - Correo no duplicado (la comprobación vive en AuthContext.register).
// - Contraseña de al menos 6 caracteres.
// - Confirmación de contraseña coincidente.
// Éxito: guarda el usuario y ABRE LA SESIÓN automáticamente (AuthContext,
// corrección del bug 1: el usuario entra directamente en la aplicación sin
// pasar por /login), muestra una notificación y redirige a la pantalla inicial.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function validate() {
    const nextErrors = {}

    if (!form.name.trim()) {
      nextErrors.name = 'El nombre es obligatorio'
    }

    if (!form.email.trim()) {
      nextErrors.email = 'El correo es obligatorio'
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Introduce un correo electrónico válido'
    }

    if (!form.password) {
      nextErrors.password = 'La contraseña es obligatoria'
    } else if (form.password.length < 6) {
      nextErrors.password = 'La contraseña debe tener al menos 6 caracteres'
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Confirma la contraseña'
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Las contraseñas no coinciden'
    }

    return nextErrors
  }

  function handleSubmit(event) {
    event.preventDefault()

    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const result = register({
      name: form.name,
      email: form.email,
      password: form.password,
    })

    if (!result.ok) {
      // El correo duplicado se muestra bajo su campo
      setErrors({ email: result.error })
      return
    }

    // register() abre la sesión automáticamente (bug 1): el usuario entra
    // directamente en la aplicación, sin la pantalla de login de por medio.
    toast.success('¡Cuenta creada! Ya estás dentro. ¡Bienvenido!')
    navigate('/', { replace: true })
  }

  return (
    <section className="page">
      <div className="container">
        <form className="auth-card card" onSubmit={handleSubmit} noValidate>
          <h1 className="auth-card__title">Crear cuenta</h1>
          <p className="auth-card__text">
            Regístrate para guardar tu colección en este navegador.
          </p>

          <div className="field">
            <label className="field__label" htmlFor="register-name">
              Nombre completo
            </label>
            <input
              id="register-name"
              name="name"
              type="text"
              className="input"
              placeholder="Tu nombre"
              autoComplete="name"
              value={form.name}
              onChange={updateField}
            />
            {errors.name && <p className="field__error">{errors.name}</p>}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="register-email">
              Correo electrónico
            </label>
            <input
              id="register-email"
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
            <label className="field__label" htmlFor="register-password">
              Contraseña
            </label>
            <input
              id="register-password"
              name="password"
              type="password"
              className="input"
              placeholder="Mínimo 6 caracteres"
              autoComplete="new-password"
              value={form.password}
              onChange={updateField}
            />
            {errors.password && (
              <p className="field__error">{errors.password}</p>
            )}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="register-confirm">
              Confirmar contraseña
            </label>
            <input
              id="register-confirm"
              name="confirmPassword"
              type="password"
              className="input"
              placeholder="Repite la contraseña"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={updateField}
            />
            {errors.confirmPassword && (
              <p className="field__error">{errors.confirmPassword}</p>
            )}
          </div>

          <button type="submit" className="btn btn--block">
            Crear cuenta
          </button>

          <p className="auth-card__footer">
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
          </p>
        </form>
      </div>
    </section>
  )
}
