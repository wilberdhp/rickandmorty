# Rick and Morty Manager

SPA académica construida con **React 19 + Vite** para consultar los personajes de la serie _Rick and Morty_, navegar su listado por páginas y gestionar una colección local: crear, editar, eliminar y restablecer personajes sin tocar la API, que se trata como fuente de solo lectura.

Repositorio: [github.com/wilberdhp/rickandmorty](https://github.com/wilberdhp/rickandmorty)

---

## Características

### Autenticación local (sin backend)

- **Registro** con validaciones: campos obligatorios, formato de correo, correo no duplicado, contraseña de al menos 6 caracteres y confirmación coincidente. Los errores se muestran bajo cada campo.
- **Inicio de sesión automático tras el registro**: el usuario entra directamente en la aplicación, sin pasar por `/login`.
- **Inicio de sesión** con mensajes genéricos (no revela si falla el correo o la contraseña) y **cierre de sesión**.
- **Rutas protegidas y públicas**: `/` y `/characters` exigen sesión; `/login` y `/register` redirigen al interior si ya la hay. La sesión persiste al recargar (localStorage) y el botón Atrás no reabre páginas privadas tras `logout`.

### Personajes con paginación de la API

- La [Rick and Morty API](https://rickandmortyapi.com/documentation) entrega el listado en **páginas de 20 personajes**: la app pide **una página por visita** (la descarga masiva de las 42 páginas satura la API y puede bloquear las respuestas).
- La página activa vive en la **URL** (`/characters?page=N`): cualquier página es compartible como enlace y el botón Atrás del navegador navega entre páginas.
- Controles de paginación: **Anterior / Siguiente** (deshabilitados en los extremos), indicador «Página X de 42» y **salto libre** «Ir a la página».
- **Vista «Página no existente»**: si se pide una página fuera del rango de la API (p. ej. `?page=999`) o mal formada (`?page=abc`), se muestra un panel con el aviso y el botón «Volver a la página 1».
- Estados de **carga** (spinner) y **error** (mensaje + Reintentar) diferenciados.

### CRUD sobre la colección local

- **Crear** y **editar** con el mismo formulario en modal (nombre, especie, estado, género y URL de imagen validados); **eliminar** y **restablecer colección** con confirmación en modal. Sin `alert()` ni `confirm()`: modales accesibles y notificaciones (react-hot-toast).
- La API es **solo lectura**: toda escritura se aplica a una **capa superpuesta (overlay)** en localStorage:
  - los personajes **creados** aparecen al inicio de la página 1 con el badge «Creado»;
  - las **ediciones** sobre personajes de la API se guardan por `id` y se superponen al renderizar (badge «Editado»);
  - los **eliminados** de la API se ocultan en cualquier página;
  - **Restablecer** descarta todos los cambios y vuelve a los datos originales.
- Migración automática del esquema antiguo (colección completa) al esquema del overlay.

### Experiencia de usuario

- **Tema claro/oscuro** persistido, aplicado a toasts, modales y componentes.
- **Home** privada con saludo personalizado y estadísticas locales sin peticiones de red (total de la API en caché, creados, ediciones y eliminaciones).
- **Accesibilidad**: foco contenido en modales, `aria-invalid` en campos con error, etiquetas asociadas, badges con color + texto (contraste AA en ambos temas) y respeto de `prefers-reduced-motion`.
- **Responsive**: móvil, tablet y escritorio.

## Stack técnico

| Herramienta                                    | Uso                                               |
| ---------------------------------------------- | ------------------------------------------------- |
| [React 19](https://react.dev)                  | Interfaz con Context API, hooks y React Router 7  |
| [Vite 7](https://vite.dev)                     | Entorno de desarrollo y build de producción (SWC) |
| [react-router-dom 7](https://reactrouter.com)  | Rutas públicas/privadas y página en la URL        |
| [react-hot-toast](https://react-hot-toast.com) | Notificaciones de éxito/error                     |
| [lucide-react](https://lucide.dev)             | Iconografía SVG                                   |
| [Oxlint](https://oxc.rs)                       | Linting con `oxlint`                              |
| [pnpm](https://pnpm.io)                        | Gestión de dependencias                           |

## Estructura del proyecto

```
rickandmorty/
├── index.html                    # Punto de entrada HTML (lang="es")
├── public/
│   └── icon.png
├── src/
│   ├── main.jsx                  # Bootstrap: router + providers + Toaster
│   ├── App.jsx                   # Definición de rutas públicas y privadas
│   ├── index.css                 # Design system completo (temas, componentes)
│   ├── components/
│   │   ├── Navbar.jsx            # Navegación, usuario y alternancia de tema
│   │   ├── ProtectedRoute.jsx    # Guardas de rutas privadas/públicas
│   │   ├── CharacterCard.jsx     # Tarjeta: imagen, badges, editar/eliminar
│   │   ├── CharacterForm.jsx     # Formulario compartido de crear/editar
│   │   └── Modal.jsx             # Modal accesible (foco, Escape, overlay)
│   ├── context/
│   │   ├── AuthContext.jsx       # Sesión: register/login/logout
│   │   └── ThemeContext.jsx      # Tema claro/oscuro persistido
│   ├── pages/
│   │   ├── Home.jsx              # Bienvenida y estadísticas locales
│   │   ├── Characters.jsx        # Paginación de la API + CRUD completo
│   │   ├── Login.jsx
│   │   └── Register.jsx
│   └── services/
│       ├── api.js                # fetch a la API (solo lectura, paginado)
│       └── storage.js            # TODAS las operaciones de localStorage
├── vite.config.js
└── package.json
```

## Páginas y rutas

| Ruta                 | Acceso  | Contenido                                                  |
| -------------------- | ------- | ---------------------------------------------------------- |
| `/login`             | pública | Inicio de sesión                                           |
| `/register`          | pública | Registro (auto-inicia sesión al crear la cuenta)           |
| `/`                  | privada | Home: saludo, estadísticas y acceso a personajes           |
| `/characters?page=N` | privada | Listado paginado de 20 en 20 + CRUD                        |
| Cualquier otra       | —       | Redirección a `/`, que exige sesión (sin ella, a `/login`) |

## Almacenamiento local (claves `rmm:`)

Toda la persistencia está centralizada en `src/services/storage.js`, con lectura/escritura segura ante JSON corrupto o almacenamiento lleno/bloqueado.

| Clave            | Contenido                                                                |
| ---------------- | ------------------------------------------------------------------------ |
| `rmm:users`      | Usuarios registrados (incluye contraseña: **solo académico**, ver aviso) |
| `rmm:session`    | Sesión activa `{ id, name, email }` — **nunca** la contraseña            |
| `rmm:created`    | Personajes creados por el usuario (badge «Creado»)                       |
| `rmm:edits`      | Ediciones sobre personajes de la API, `{ [id]: campos }`                 |
| `rmm:deleted`    | `id`s de la API que el usuario eliminó (se ocultan en cualquier página)  |
| `rmm:api-info`   | Caché `{ count, pages }` para las estadísticas de Home (sin red)         |
| `rmm:theme`      | Tema seleccionado (`light` / `dark`)                                     |
| `rmm:characters` | Clave legado del esquema anterior; se migra y elimina sola               |

## Requisitos e instalación

- **Node.js** ≥ 20.19 (probado con Node 24) y **pnpm** (probado con pnpm 12; `npm` también funciona).

```bash
git clone https://github.com/wilberdhp/rickandmorty.git
cd rickandmorty
pnpm install
pnpm dev        # http://localhost:5173
```

## Scripts

| Comando        | Descripción                                |
| -------------- | ------------------------------------------ |
| `pnpm dev`     | Servidor de desarrollo con HMR             |
| `pnpm build`   | Build de producción en `dist/`             |
| `pnpm preview` | Sirve el build localmente para comprobarlo |
| `pnpm lint`    | ESLint sobre todo el proyecto              |

## Metodología por etapas

El proyecto se desarrolla como práctica didáctica, con una rama por etapa fusionada a `main` mediante pull request:

| Etapa | Contenido                                               |
| ----- | ------------------------------------------------------- |
| 1–4   | Montaje de la SPA, almacenamiento seguro, sesión y tema |
| 5     | Autenticación (registro/login/logout, rutas protegidas) |
| 6     | Home privada con estadísticas                           |
| 7     | Personajes desde la API (solo lectura, estados)         |
| 8     | CRUD completo sobre copia local                         |
| 9     | Diseño: paleta AA, responsive, accesibilidad            |
| 10    | Pruebas de regresión, build y despliegue                |

### Correcciones aplicadas (revisión de calidad)

1. **Auto-login al registrarse**: el registro abre sesión y lleva directo a la aplicación.
2. **Paginación 20 en 20**: se pide una página por visita (antes se descargaban 42 en paralelo y la API bloqueaba), página compartible por URL y vista «Página no existente».
3. **Ids siempre válidos**: respaldo cuando `crypto.randomUUID()` no está disponible (contextos no seguros) y guardas en editar/eliminar.

## Pruebas realizadas

- Verificación manual en navegador de los flujos completos: registro con auto-login, login/logout y rutas protegidas, navegación entre páginas (incl. salto al 42 y páginas inválidas), CRUD completo con persistencia al recargar y restablecimiento, temas y responsive (375 px–1280 px).
- `pnpm lint` y `pnpm build` sin errores; consola limpia (sin errores ni promesas rechazadas) durante toda la pasada de CRUD.

## Puesta en producción (Vercel)

Vite genera un sitio estático en `dist/`, así que el despliegue es directo:

1. Importa el repositorio en [vercel.com](https://vercel.com): el preset **Vite** se detecta solo (`pnpm build` → `dist/`).
2. Para que las rutas de la SPA funcionen al recargar (`/login`, `/characters?page=3`…), añade una reescritura de todas las rutas a `index.html` (en el panel de Vercel o con un `vercel.json`).
3. Alternativa CLI: `pnpm build && npx vercel deploy --prebuilt`.

## Aviso académico de seguridad

Este proyecto almacena usuarios y contraseñas en **localStorage** con fines exclusivamente didácticos: ilustra la persistencia en el cliente dentro del alcance de la práctica. Una aplicación real **nunca** debe gestionar credenciales en el navegador: eso corresponde a un backend con hash de contraseñas (bcrypt/argon2), tokens de sesión y transporte HTTPS.
