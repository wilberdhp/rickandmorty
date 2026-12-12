// Home: pantalla de bienvenida privada (ruta /).
// - Saludo personalizado con el nombre del usuario autenticado (useAuth).
// - Descripción de la aplicación y acceso a la página Characters.
// - Resumen visual de la colección SIN peticiones a la red:
//     · total de personajes de la API (caché rmm:api-info, que se sincroniza
//       al visitar Characters con la paginación de 20 en 20 del bug 2);
//     · personajes creados, ediciones guardadas y eliminaciones del usuario
//       (capa superpuesta del CRUD en localStorage).
import { Link } from 'react-router-dom'
import { Database, Pencil, Trash2, UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  getApiInfo,
  getCharacterEdits,
  getCreatedCharacters,
  getDeletedCharacterIds,
} from '../services/storage'

export default function Home() {
  const { user } = useAuth()

  const apiInfo = getApiInfo()
  const createdCount = getCreatedCharacters().length
  const editsCount = Object.keys(getCharacterEdits()).length
  const deletedCount = getDeletedCharacterIds().length

  const cards = [
    { label: 'Personajes en la API', value: apiInfo ? apiInfo.count : '—', icon: Database },
    { label: 'Creados por ti', value: createdCount, icon: UserPlus },
    { label: 'Ediciones guardadas', value: editsCount, icon: Pencil },
    { label: 'Eliminados', value: deletedCount, icon: Trash2 },
  ]

  return (
    <section className="page">
      <div className="container">
        <h1 className="page__title">¡Hola, {user.name}!</h1>
        <p className="page__subtitle">
          Rick and Morty Manager te permite consultar los personajes de la
          serie por páginas de 20, crear los tuyos propios y gestionar tu
          colección local. Tus datos se guardan en este navegador: ninguna
          información sale de él.
        </p>

        <div className="stats-grid">
          {cards.map((card) => {
            // Binding local en mayúsculas para renderizar el icono como componente
            const Icon = card.icon

            return (
              <div className="stat-card" key={card.label}>
                <Icon size={20} className="stat-card__icon" aria-hidden="true" />
                <span className="stat-card__value">{card.value}</span>
                <span className="stat-card__label">{card.label}</span>
              </div>
            )
          })}
        </div>

        {apiInfo === null && (
          <p className="home__hint">
            Visita la página Characters para sincronizar el total de la API:
            los datos se descargan de 20 en 20 porque la API bloquea las
            descargas masivas (corrección del bug 2).
          </p>
        )}

        <div className="home__actions">
          <Link className="btn" to="/characters">
            Ir a personajes
          </Link>
        </div>
      </div>
    </section>
  )
}
