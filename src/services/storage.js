// storage.js: centraliza TODAS las operaciones de localStorage del proyecto.
// Claves independientes y descriptivas (prefijo "rmm:" = Rick and Morty Manager):
// - usuarios registrados        -> rmm:users
// - sesión activa               -> rmm:session
// - tema seleccionado           -> rmm:theme
// - personajes CREADOS por el usuario -> rmm:created
// - EDICIONES sobre la API (por id)   -> rmm:edits      ({ "1": { campos } })
// - ids ELIMINADOS de la API          -> rmm:deleted    ([1, 5, ...])
// - caché del total de la API         -> rmm:api-info   ({ count, pages })
// - (legado) colección completa       -> rmm:characters (se migra y se elimina)
//
// Con la paginación (corrección del bug 2) la app ya no descarga las 42
// páginas de golpe: la copia local pasa a ser una CAPA SUPERPUESTA (overlay)
// sobre las páginas que pide la API. Todas las funciones usan JSON.stringify()
// / JSON.parse() y capturan los errores (localStorage lleno o bloqueado)
// sin romper la aplicación.

// Claves centralizadas en un único lugar (congeladas para evitar cambios accidentales)
export const STORAGE_KEYS = Object.freeze({
  users: 'rmm:users',
  session: 'rmm:session',
  characters: 'rmm:characters', // legado: colección completa del esquema anterior
  created: 'rmm:created',
  edits: 'rmm:edits',
  deleted: 'rmm:deleted',
  apiInfo: 'rmm:api-info',
  theme: 'rmm:theme',
})

const SESSION_KEY = STORAGE_KEYS.session
const THEME_KEY = STORAGE_KEYS.theme
const USERS_KEY = STORAGE_KEYS.users
const CHARACTERS_KEY = STORAGE_KEYS.characters
const CREATED_KEY = STORAGE_KEYS.created
const EDITS_KEY = STORAGE_KEYS.edits
const DELETED_KEY = STORAGE_KEYS.deleted
const API_INFO_KEY = STORAGE_KEYS.apiInfo

/* ---------- Helpers internos de lectura/escritura segura ---------- */

// Lee y parsea una clave de localStorage. Devuelve null si no existe o si
// el contenido no es JSON válido (evita que un dato corrupto rompa la app).
function readJson(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  } catch (error) {
    console.error(`[storage] No se pudo leer "${key}":`, error)
    return null
  }
}

// Serializa y guarda un valor en localStorage. Devuelve true si tuvo éxito.
function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (error) {
    console.error(`[storage] No se pudo guardar "${key}":`, error)
    return false
  }
}

/* ---------- Identificadores únicos ---------- */

// Genera un id único. crypto.randomUUID() solo existe en contextos seguros
// (https o localhost); este respaldo evita fallos si la app se abre por una
// IP de red local (parte de la corrección del bug 3: ids null).
export function generateId() {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID()
  }
  return `rmm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/* ---------- Sesión activa (Etapa 3) ---------- */

// Devuelve el usuario de la sesión activa ({ id, name, email }) o null.
// La sesión NUNCA guarda la contraseña: solo los datos públicos del usuario.
export function getSession() {
  return readJson(SESSION_KEY)
}

// Guarda la sesión activa. Recibe el usuario SIN la contraseña.
export function saveSession(user) {
  return writeJson(SESSION_KEY, user)
}

// Elimina la sesión activa (logout). Los usuarios registrados se conservan.
export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
    return true
  } catch (error) {
    console.error('[storage] No se pudo eliminar la sesión:', error)
    return false
  }
}

/* ---------- Usuarios registrados (Etapa 5) ---------- */

// Devuelve la lista de usuarios registrados ([] si no hay ninguno o si el
// dato almacenado no es un array válido).
export function getRegisteredUsers() {
  const users = readJson(USERS_KEY)
  return Array.isArray(users) ? users : []
}

// Guarda la lista completa de usuarios registrados.
export function saveRegisteredUsers(users) {
  return writeJson(USERS_KEY, users)
}

/* ---------- Capa superpuesta del CRUD (paginación, bug 2) ---------- */

// Personajes CREADOS por el usuario: se muestran al principio de la página 1.
export function getCreatedCharacters() {
  const created = readJson(CREATED_KEY)
  return Array.isArray(created) ? created : []
}

export function saveCreatedCharacters(created) {
  return writeJson(CREATED_KEY, created)
}

// EDICIONES sobre personajes de la API: mapa { [id]: { campos editados } }.
// Se aplican al renderizar cualquier página que contenga ese personaje.
export function getCharacterEdits() {
  const edits = readJson(EDITS_KEY)
  return edits && typeof edits === 'object' && !Array.isArray(edits)
    ? edits
    : {}
}

export function saveCharacterEdits(edits) {
  return writeJson(EDITS_KEY, edits)
}

// Ids ELIMINADOS de la API: se ocultan en cualquier página del listado.
export function getDeletedCharacterIds() {
  const deleted = readJson(DELETED_KEY)
  return Array.isArray(deleted) ? deleted : []
}

export function saveDeletedCharacterIds(ids) {
  return writeJson(DELETED_KEY, ids)
}

// Caché del total de personajes y páginas que informa la API (la usa Home
// para sus estadísticas sin hacer peticiones).
export function getApiInfo() {
  const info = readJson(API_INFO_KEY)
  return info && typeof info === 'object' && !Array.isArray(info) ? info : null
}

export function saveApiInfo(info) {
  return writeJson(API_INFO_KEY, info)
}

// Elimina TODOS los datos de personajes (overlay, caché y clave legado).
// Lo usa «Restablecer colección».
export function clearCharacterData() {
  try {
    ;[CREATED_KEY, EDITS_KEY, DELETED_KEY, API_INFO_KEY, CHARACTERS_KEY].forEach(
      (key) => localStorage.removeItem(key),
    )
    return true
  } catch (error) {
    console.error('[storage] No se pudieron borrar los datos:', error)
    return false
  }
}

// Migración del esquema anterior (colección completa en rmm:characters) al
// esquema del overlay: los personajes creados pasan a rmm:created y la clave
// legado se elimina. Las ediciones y borrados del esquema antiguo no se pueden
// distinguir de los datos originales, así que vuelven a mostrarse tal cual
// vienen de la API. Idempotente: se puede llamar en cada arranque.
export function migrateLegacyCollection() {
  const legacy = readJson(CHARACTERS_KEY)
  if (!Array.isArray(legacy)) return

  const created = legacy.filter((character) => character && character.isCreated)
  if (created.length > 0) {
    saveCreatedCharacters(created)
  }
  try {
    localStorage.removeItem(CHARACTERS_KEY)
  } catch (error) {
    console.error('[storage] No se pudo eliminar la clave legado:', error)
  }
}

/* ---------- Tema (Etapa 4) ---------- */

// Temas válidos de la aplicación
export const THEMES = Object.freeze({
  dark: 'dark',
  light: 'light',
})

// Devuelve el tema guardado ('light' o 'dark') o null si no hay preferencia
// o el valor almacenado no es válido (corrupto o editado a mano).
export function getSavedTheme() {
  const saved = readJson(THEME_KEY)
  return saved === THEMES.dark || saved === THEMES.light ? saved : null
}

// Guarda la preferencia de tema en localStorage.
export function saveTheme(theme) {
  return writeJson(THEME_KEY, theme)
}
