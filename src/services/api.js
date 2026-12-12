// api.js: comunicación con la Rick and Morty API mediante fetch + async/await.
//
// Endpoint base: https://rickandmortyapi.com/api/character  (sin API Key)
// Documentación: https://rickandmortyapi.com/documentation
//
// Reglas importantes:
// - La API es de SOLO LECTURA: aquí solo hay funciones GET. Las operaciones
//   de escritura (crear/editar/eliminar) se hacen SIEMPRE sobre la capa
//   superpuesta en localStorage, nunca contra la API.
// - PAGINACIÓN (corrección del bug 2): la API entrega el listado en páginas
//   de 20 personajes (info.pages = 42). La app pide UNA página por visita:
//   pedir las 42 a la vez en paralelo saturaba la API y podía bloquear las
//   respuestas de las imágenes y del propio listado.
// - De cada personaje se conservan: id, name, status, species, gender, image.

const API_URL = 'https://rickandmortyapi.com/api/character'

// Crea un Error con un atributo `kind` para que la página reaccione de forma
// distinta a cada caso:
// - kind: 'not-found' -> la página pedida no existe en la API (respuesta 404)
// - kind: 'network'   -> fallo de red, del servidor o de la respuesta
function fetchError(kind, message) {
  const error = new Error(message)
  error.kind = kind
  return error
}

// Descarga UNA página del listado y devuelve { info, characters }:
// - info: { count, pages, next, prev } (paginación oficial de la API)
// - characters: la página recortada a los campos que usa la aplicación.
// Lanza un Error con `kind` si la petición o la respuesta fallan.
export async function fetchCharactersPage(page) {
  let response
  try {
    response = await fetch(`${API_URL}?page=${page}`)
  } catch {
    throw fetchError('network', 'No se pudo conectar con la API')
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw fetchError('not-found', `La página ${page} no existe en la API`)
    }
    throw fetchError(
      'network',
      `La API respondió con el estado ${response.status}`,
    )
  }

  let data
  try {
    data = await response.json()
  } catch {
    throw fetchError('network', 'La API devolvió una respuesta no válida')
  }

  const results = Array.isArray(data.results) ? data.results : []
  return {
    info: data.info ?? null,
    characters: results.map(toLocalCharacter),
  }
}

// Recorta un personaje de la API a los campos que usa la aplicación: la capa
// local ocupa menos espacio en localStorage y evita guardar datos sin uso.
function toLocalCharacter(character) {
  return {
    id: character.id,
    name: character.name,
    status: character.status,
    species: character.species,
    gender: character.gender,
    image: character.image,
  }
}

/* ---------- Etiquetas de los valores cerrados de la API (UI en español) ---------- */

// La API usa estos valores exactos en los campos status y gender. Sus
// etiquetas viven aquí y CharacterCard / CharacterForm las reutilizan (un
// único punto de verdad). Este módulo no exporta componentes de React, por
// eso es el lugar correcto para constantes compartidas (react-refresh).
export const STATUS_META = Object.freeze({
  Alive: { label: 'Vivo', className: 'badge--alive' },
  Dead: { label: 'Fallecido', className: 'badge--dead' },
  unknown: { label: 'Estado desconocido', className: 'badge--unknown' },
})

export const GENDER_META = Object.freeze({
  Female: 'Femenino',
  Male: 'Masculino',
  Genderless: 'Sin género',
  unknown: 'Desconocido',
})
