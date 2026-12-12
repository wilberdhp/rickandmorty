// CharacterCard: tarjeta reutilizable para mostrar un personaje (imagen,
// nombre, estado, especie y género) con sus botones de Editar y Eliminar.
// Se renderiza con map() desde la página Characters. Las etiquetas de los
// valores de la API (status/gender) viven en services/api.js.
import { Pencil, Trash2 } from 'lucide-react'
import { GENDER_META, STATUS_META } from '../services/api'

export default function CharacterCard({ character, onEdit, onDelete }) {
  const statusMeta = STATUS_META[character.status] ?? STATUS_META.unknown
  const genderLabel = GENDER_META[character.gender] ?? GENDER_META.unknown

  return (
    <article className="card character-item">
      <img
        className="character-item__image"
        src={character.image}
        alt={`Retrato de ${character.name}`}
        loading="lazy"
      />
      <div className="character-item__info">
        <h3 className="character-item__name">{character.name}</h3>
        <div className="character-item__badges">
          <span className={`badge ${statusMeta.className}`}>
            {statusMeta.label}
          </span>
          {character.isCreated && (
            <span className="badge badge--created">Creado</span>
          )}
          {character.isEdited && (
            <span className="badge badge--edited">Editado</span>
          )}
        </div>
        <p className="character-item__meta">
          {character.species} · {genderLabel}
        </p>
        <div className="character-item__actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onEdit(character)}
            aria-label={`Editar a ${character.name}`}
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--danger"
            onClick={() => onDelete(character)}
            aria-label={`Eliminar a ${character.name}`}
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  )
}
