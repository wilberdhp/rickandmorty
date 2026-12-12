// Characters: página privada principal (ruta /characters).
// - PAGINACIÓN (corrección del bug 2): la API entrega los datos en páginas de
//   20 personajes y se pide UNA página por vez (la descarga paralela de las
//   42 páginas saturaba la API y podía bloquear las respuestas). La página
//   activa vive en la URL (?page=N): los enlaces son compartibles y el botón
//   Atrás del navegador navega entre páginas.
// - «Página no existente»: si se pide una página fuera del rango de la API
//   (p. ej. ?page=999 o ?page=abc) se muestra una vista dedicada con el
//   aviso y el botón para volver a la página 1.
// - CRUD (Etapa 8) sobre la copia local como CAPA SUPERPUESTA (overlay):
//     · personajes creados -> rmm:created (se muestran al inicio de la pág. 1)
//     · ediciones          -> rmm:edits   ({ [id]: campos }, se aplican al render)
//     · ids eliminados     -> rmm:deleted (se ocultan en cualquier página)
//   La API sigue siendo SOLO LECTURA.
// - Estados: carga (spinner), error (Reintentar), página no existente y éxito
//   (listado + controles de paginación).
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import CharacterCard from '../components/CharacterCard'
import CharacterForm from '../components/CharacterForm'
import Modal from '../components/Modal'
import { fetchCharactersPage } from '../services/api'
import {
  clearCharacterData,
  generateId,
  getApiInfo,
  getCharacterEdits,
  getCreatedCharacters,
  getDeletedCharacterIds,
  migrateLegacyCollection,
  saveApiInfo,
  saveCharacterEdits,
  saveCreatedCharacters,
  saveDeletedCharacterIds,
} from '../services/storage'

// Migración del esquema anterior (colección completa en rmm:characters) al
// esquema del overlay. Se ejecuta una vez al cargar el módulo, ANTES de que
// los inicializadores de estado lean las claves nuevas; es idempotente.
migrateLegacyCollection()

// Devuelve una copia del objeto sin la clave indicada (helper para descartar
// la edición de un personaje eliminado).
function removeKey(object, key) {
  const copy = { ...object }
  delete copy[key]
  return copy
}

// Analiza el parámetro ?page= de la URL. Devuelve null si no es un entero
// válido >= 1: la vista «Página no existente» lo trata como fuera de rango.
function parsePageParam(rawPage) {
  const page = Number(rawPage)
  if (!Number.isInteger(page) || page < 1) return null
  return page
}

export default function Characters() {
  // La página activa vive en la URL: /characters?page=3 se puede compartir y
  // el botón Atrás del navegador funciona entre páginas.
  const [searchParams, setSearchParams] = useSearchParams()
  const rawPage = searchParams.get('page') ?? '1'
  const page = parsePageParam(rawPage)

  const [state, setState] = useState('loading') // loading | error | not-found | success
  const [pageData, setPageData] = useState(null) // { info, results } crudos de la API
  const [attempt, setAttempt] = useState(0) // Reintentar lo incrementa

  // Capa superpuesta del CRUD, inicializada desde localStorage una sola vez.
  const [createdChars, setCreatedChars] = useState(() => getCreatedCharacters())
  const [edits, setEdits] = useState(() => getCharacterEdits())
  const [deletedIds, setDeletedIds] = useState(() => getDeletedCharacterIds())

  // Número libre del control «Ir a la página»: NO controlado. El input lleva
  // key={page} para que React lo remonte con el valor nuevo en cada cambio de
  // página (así no hace falta sincronizarlo con un efecto adicional).
  const [jumpVersion, setJumpVersion] = useState(0)
  const jumpKey = `${page ?? 'nf'}-${jumpVersion}`

  // Modales del CRUD: creación, edición (personaje), borrado (personaje) y
  // restablecimiento.
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [resetting, setResetting] = useState(false)

  const deletedSet = useMemo(() => new Set(deletedIds), [deletedIds])

  // Lista final de la página: datos crudos de la API con el overlay aplicado
  // (borrados fuera, ediciones encima y, en la página 1, los personajes
  // propios delante de los de la API).
  const pageCharacters = useMemo(() => {
    if (!pageData) return []

    const apiChars = pageData.results
      .filter((character) => !deletedSet.has(character.id))
      .map((character) =>
        edits[character.id]
          ? { ...character, ...edits[character.id], isEdited: true }
          : character,
      )

    return page === 1 ? [...createdChars, ...apiChars] : apiChars
  }, [pageData, page, deletedSet, edits, createdChars])

  // Carga de la página activa desde la API (una sola petición por página).
  // Todos los setState ocurren dentro de loadPage (después de await o en sus
  // ramas), nunca de forma directa en el cuerpo del efecto. `cancelled`
  // evita carreras si el usuario cambia de página antes de que llegue la
  // respuesta anterior.
  useEffect(() => {
    let cancelled = false

    async function loadPage() {
      // Página mal formada o fuera de rango lógico (0, negativa, texto):
      // ni se consulta la API; se muestra directamente la vista de aviso.
      if (page === null) {
        setPageData(null)
        setState('not-found')
        return
      }

      setState('loading')
      try {
        const { info, characters } = await fetchCharactersPage(page)
        if (cancelled) return

        // Caché del total para las estadísticas de Home (sin red allí).
        if (info && info.count) {
          saveApiInfo({ count: info.count, pages: info.pages })
        }
        setPageData({ info, results: characters })
        setState('success')
      } catch (error) {
        console.error('[Characters] Error al cargar la página:', error)
        if (cancelled) return
        setPageData(null)
        setState(error.kind === 'not-found' ? 'not-found' : 'error')
      }
    }

    loadPage()

    return () => {
      cancelled = true
    }
  }, [page, attempt])

  // Cambia la página activa (controles de paginación y «Ir a la página»).
  function goToPage(nextPage) {
    setSearchParams({ page: String(nextPage) })
  }

  function handleJumpSubmit(event) {
    event.preventDefault()
    const rawValue = new FormData(event.currentTarget).get('jump-page')
    const target = Number(rawValue)
    if (!Number.isInteger(target) || target < 1) {
      toast.error('Introduce un número de página válido (1 o mayor).')
      return
    }
    // Si el número no existe en la API, la vista «Página no existente» se
    // encarga; si coincide con la página activa, se reordena el input.
    setJumpVersion((current) => current + 1)
    goToPage(target)
  }

  // Reintento del usuario tras un error de red o del servidor.
  function handleRetry() {
    setAttempt((current) => current + 1)
  }

  /* ---------- CRUD: capa superpuesta + localStorage ---------- */

  // Mensaje único para fallos de almacenamiento (localStorage lleno o bloqueado).
  const STORAGE_ERROR =
    'No se pudo guardar en este navegador (almacenamiento lleno o bloqueado).'

  // Guarda la lista de personajes creados y notifica. Devuelve true si tuvo
  // éxito; si localStorage falla, no se toca el estado en pantalla.
  function persistCreated(updated, successMessage) {
    if (!saveCreatedCharacters(updated)) {
      toast.error(STORAGE_ERROR)
      return false
    }
    setCreatedChars(updated)
    toast.success(successMessage)
    return true
  }

  function handleCreateSubmit(values) {
    // Corrección del bug 3: el id NUNCA puede quedar null/undefined.
    // generateId() usa crypto.randomUUID() con respaldo para contextos no
    // seguros (la app servida por IP de red local).
    const newCharacter = {
      id: generateId(),
      isCreated: true,
      ...values,
    }
    if (!newCharacter.id) {
      toast.error('No se pudo generar el identificador del personaje.')
      return
    }
    if (
      persistCreated(
        [newCharacter, ...createdChars],
        `${newCharacter.name} se añadió a la colección.`,
      )
    ) {
      setCreating(false)
      // Los personajes creados aparecen al inicio de la página 1: saltamos
      // a ella para que el usuario vea el resultado sin buscarlo.
      goToPage(1)
    }
  }

  function handleEditSubmit(values) {
    // Corrección del bug 3: guarda contra estados residuales del modal.
    if (!editing || editing.id == null) return

    if (editing.isCreated) {
      // Personaje propio: se actualiza directamente en la lista de creados.
      const updated = createdChars.map((character) =>
        character.id === editing.id
          ? { ...character, ...values, isEdited: true }
          : character,
      )
      if (persistCreated(updated, `${values.name} se actualizó correctamente.`)) {
        setEditing(null)
      }
      return
    }

    // Personaje de la API: la edición se guarda por id y se superpone al
    // renderizar cualquier página que lo contenga (badge «Editado»).
    const updatedEdits = { ...edits, [editing.id]: values }
    if (!saveCharacterEdits(updatedEdits)) {
      toast.error(STORAGE_ERROR)
      return
    }
    setEdits(updatedEdits)
    toast.success(`${values.name} se actualizó correctamente.`)
    setEditing(null)
  }

  function handleDeleteConfirm() {
    // Corrección del bug 3: guarda contra estados residuales del modal.
    if (!deleting || deleting.id == null) return

    if (deleting.isCreated) {
      // Personaje propio: desaparece de la lista de creados.
      const updated = createdChars.filter(
        (character) => character.id !== deleting.id,
      )
      if (persistCreated(updated, `${deleting.name} se eliminó de la colección.`)) {
        setDeleting(null)
      }
      return
    }

    // Personaje de la API: su id entra en la lista de borrados (se oculta en
    // cualquier página) y se descarta cualquier edición pendiente sobre él.
    const updatedIds = [...deletedIds, deleting.id]
    const remainingEdits = removeKey(edits, deleting.id)
    if (!saveDeletedCharacterIds(updatedIds) || !saveCharacterEdits(remainingEdits)) {
      toast.error(STORAGE_ERROR)
      return
    }
    setDeletedIds(updatedIds)
    setEdits(remainingEdits)
    toast.success(`${deleting.name} se eliminó de la colección.`)
    setDeleting(null)
  }

  // Restablecer: borra TODA la capa superpuesta (creados, ediciones, borrados
  // y caché) y vuelve a la página 1, que se vuelve a pedir a la API.
  function handleResetConfirm() {
    setResetting(false)
    clearCharacterData()
    setCreatedChars([])
    setEdits({})
    setDeletedIds([])
    goToPage(1)
    setAttempt((current) => current + 1)
    toast.success('Colección restablecida a los datos originales de la API.')
  }

  const apiInfo = getApiInfo()

  let content
  if (state === 'loading') {
    content = (
      <div className="status-panel">
        <span className="spinner" aria-hidden="true" />
        <p>
          Descargando la página {page ?? 1} desde la Rick and Morty API (20
          personajes)…
        </p>
      </div>
    )
  } else if (state === 'not-found') {
    content = (
      <div className="status-panel">
        <p className="status-panel__title">Página no existente</p>
        <p>
          La página {page ?? rawPage} no existe en la API: el listado tiene{' '}
          {apiInfo ? `${apiInfo.pages} páginas` : 'un número desconocido de páginas'}{' '}
          de 20 personajes.
        </p>
        <button type="button" className="btn" onClick={() => goToPage(1)}>
          Volver a la página 1
        </button>
      </div>
    )
  } else if (state === 'error') {
    content = (
      <div className="status-panel">
        <p className="status-panel__title">No se pudo cargar la página.</p>
        <p>Comprueba tu conexión a internet e inténtalo de nuevo.</p>
        <button type="button" className="btn" onClick={handleRetry}>
          Reintentar
        </button>
      </div>
    )
  } else {
    content = (
      <>
        <div className="characters__toolbar">
          <p className="characters__summary">
            Página {page} de {pageData.info.pages} · {pageData.info.count}{' '}
            personajes en la API
            {createdChars.length > 0 &&
              ` · ${createdChars.length} creados por ti`}
            {deletedIds.length > 0 &&
              ` · ${deletedIds.length} eliminados`}
          </p>
          <div className="characters__toolbar-actions">
            <button
              type="button"
              className="btn btn--sm"
              onClick={() => setCreating(true)}
            >
              Crear personaje
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setResetting(true)}
            >
              Restablecer colección
            </button>
          </div>
        </div>

        {pageCharacters.length === 0 ? (
          <div className="status-panel status-panel--empty">
            <p>
              Todos los personajes de esta página fueron eliminados por ti.
            </p>
            <p>Usa «Restablecer colección» para recuperarlos.</p>
          </div>
        ) : (
          <div className="characters-grid">
            {pageCharacters.map((character) => (
              <CharacterCard
                key={character.id}
                character={character}
                onEdit={setEditing}
                onDelete={setDeleting}
              />
            ))}
          </div>
        )}

        {/* Controles de paginación: la API entrega los datos de 20 en 20 */}
        <nav className="pager" aria-label="Paginación de personajes">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            disabled={!pageData.info.prev}
            onClick={() => goToPage(page - 1)}
          >
            Anterior
          </button>
          <span className="pager__status">
            Página {page} de {pageData.info.pages}
          </span>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            disabled={!pageData.info.next}
            onClick={() => goToPage(page + 1)}
          >
            Siguiente
          </button>
          <form className="pager__jump" onSubmit={handleJumpSubmit}>
            <input
              key={jumpKey}
              type="number"
              min="1"
              name="jump-page"
              className="input pager__jump-input"
              aria-label="Ir a la página número"
              defaultValue={String(page ?? '')}
            />
            <button type="submit" className="btn btn--sm">
              Ir
            </button>
          </form>
        </nav>
      </>
    )
  }

  return (
    <section className="page">
      <div className="container">
        <h1 className="page__title">Personajes</h1>
        <p className="page__subtitle">
          La API entrega los personajes de 20 en 20: navega con la paginación,
          salta a cualquier página y gestiona tu colección. Los personajes que
          crees, edites o elimines se guardan en este navegador.
        </p>
        {content}
      </div>

      {/* ---- Modales del CRUD ---- */}
      {creating && (
        <Modal title="Crear personaje" onClose={() => setCreating(false)}>
          <CharacterForm
            submitLabel="Crear personaje"
            onSubmit={handleCreateSubmit}
            onCancel={() => setCreating(false)}
          />
        </Modal>
      )}

      {editing && (
        <Modal
          title={`Editar a ${editing.name}`}
          onClose={() => setEditing(null)}
        >
          <CharacterForm
            initialCharacter={editing}
            submitLabel="Guardar cambios"
            onSubmit={handleEditSubmit}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {deleting && (
        <Modal title="Eliminar personaje" onClose={() => setDeleting(null)}>
          <p>
            ¿Seguro que quieres eliminar a <strong>{deleting.name}</strong> de
            tu colección? Podrás recuperarlo con «Restablecer colección».
          </p>
          <div className="modal__actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setDeleting(null)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={handleDeleteConfirm}
            >
              Eliminar
            </button>
          </div>
        </Modal>
      )}

      {resetting && (
        <Modal title="Restablecer colección" onClose={() => setResetting(false)}>
          <p>
            Se descartarán todos tus cambios (personajes creados, editados y
            eliminados) y el listado volverá a mostrar los datos originales de
            la API. ¿Quieres continuar?
          </p>
          <div className="modal__actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setResetting(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--danger"
              onClick={handleResetConfirm}
            >
              Sí, restablecer
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
