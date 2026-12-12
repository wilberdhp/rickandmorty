// ThemeContext: contexto global del tema (claro / oscuro).
// - Expone el estado `theme` ('dark' | 'light') y la función `toggleTheme`.
// - Aplica el tema en <html> mediante el atributo data-theme: las dos paletas
//   ya están definidas en index.css con variables CSS, así que cambiar el
//   atributo retematiza toda la aplicación sin estilos duplicados ni estilos
//   inline.
// - Persiste la preferencia en localStorage (via storage.js) y la restaura al
//   recargar. El tema por defecto es el oscuro.
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getSavedTheme, saveTheme, THEMES } from '../services/storage'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  // Inicialización perezosa: el primer render ya parte de la preferencia guardada.
  const [theme, setTheme] = useState(() => getSavedTheme() ?? THEMES.dark)

  // Cada cambio de tema se refleja en <html> y se guarda en localStorage.
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    saveTheme(theme)
  }, [theme])

  const value = useMemo(
    () => ({
      theme,
      toggleTheme: () =>
        setTheme((current) =>
          current === THEMES.dark ? THEMES.light : THEMES.dark,
        ),
    }),
    [theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

// Hook de consumo del tema. Lanza un error claro si se usa fuera del provider.
// Se mantiene en este archivo porque es la API de consumo de ESTE contexto
// (patrón estándar de los contextos de React: provider y hook juntos). La
// regla react-refresh/only-export-components es una limitación del
// fast-refresh en desarrollo, no un problema de la aplicación, y se desactiva
// únicamente para este export.
// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme debe usarse dentro de <ThemeProvider>')
  }
  return context
}
