// CharacterForm: formulario reutilizable para CREAR y EDITAR personajes
// (el mismo formulario para ambas operaciones, sin duplicar lógica).
// Valida nombre, especie, estado (Alive/Dead/unknown), género
// (Female/Male/Genderless/unknown) y URL de imagen; los errores se muestran
// bajo cada campo. Los mapas de etiquetas se importan de services/api.js
// para mantener una única fuente de verdad.
import { useState } from 'react'
import { GENDER_META, STATUS_META } from '../services/api'

// Opciones de los selectores, derivadas de los mapas de etiquetas
const STATUS_OPTIONS = Object.entries(STATUS_META).map(([value, meta]) => ({
  value,
  label: meta.label,
}))

const GENDER_OPTIONS = Object.entries(GENDER_META).map(([value, label]) => ({
  value,
  label,
}))

const INITIAL_VALUES = {
  name: '',
  status: 'Alive',
  species: '',
  gender: 'unknown',
  image: '',
}

// Devuelve el mapa de errores del formulario ({ campo: mensaje })
function validate(values) {
  const errors = {}
  if (values.name.trim().length < 2) {
    errors.name = 'El nombre debe tener al menos 2 caracteres.'
  }
  if (!values.species.trim()) {
    errors.species = 'La especie es obligatoria.'
  }
  if (!/^https?:\/\/\S+\.\S+/.test(values.image.trim())) {
    errors.image = 'Debe ser una URL válida que empiece por http(s)://.'
  }
  return errors
}

export default function CharacterForm({
  initialCharacter,
  submitLabel,
  onSubmit,
  onCancel,
}) {
  // Valores iniciales: los del personaje en edición, o los por defecto
  const [values, setValues] = useState(() =>
    initialCharacter
      ? {
          name: initialCharacter.name,
          status: initialCharacter.status,
          species: initialCharacter.species,
          gender: initialCharacter.gender,
          image: initialCharacter.image,
        }
      : INITIAL_VALUES,
  )
  const [errors, setErrors] = useState({})

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    // Limpia espacios antes de entregar los valores a la página
    onSubmit({
      name: values.name.trim(),
      status: values.status,
      species: values.species.trim(),
      gender: values.gender,
      image: values.image.trim(),
    })
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label className="field__label" htmlFor="character-name">
          Nombre
        </label>
        <input
          id="character-name"
          name="name"
          type="text"
          className="input"
          value={values.name}
          onChange={handleChange}
          placeholder="Rick Sánchez"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'character-name-error' : undefined}
        />
        {errors.name && (
          <p className="field__error" id="character-name-error">
            {errors.name}
          </p>
        )}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="character-status">
          Estado
        </label>
        <select
          id="character-status"
          name="status"
          className="select"
          value={values.status}
          onChange={handleChange}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="character-species">
          Especie
        </label>
        <input
          id="character-species"
          name="species"
          type="text"
          className="input"
          value={values.species}
          onChange={handleChange}
          placeholder="Humano, alien, robot…"
          aria-invalid={errors.species ? true : undefined}
          aria-describedby={
            errors.species ? 'character-species-error' : undefined
          }
        />
        {errors.species && (
          <p className="field__error" id="character-species-error">
            {errors.species}
          </p>
        )}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="character-gender">
          Género
        </label>
        <select
          id="character-gender"
          name="gender"
          className="select"
          value={values.gender}
          onChange={handleChange}
        >
          {GENDER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="character-image">
          URL de la imagen
        </label>
        <input
          id="character-image"
          name="image"
          type="url"
          className="input"
          value={values.image}
          onChange={handleChange}
          placeholder="https://…"
          aria-invalid={errors.image ? true : undefined}
          aria-describedby={errors.image ? 'character-image-error' : undefined}
        />
        {errors.image && (
          <p className="field__error" id="character-image-error">
            {errors.image}
          </p>
        )}
      </div>

      <div className="modal__actions">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={onCancel}
        >
          Cancelar
        </button>
        <button type="submit" className="btn">
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
