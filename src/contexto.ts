import { createContext, useContext } from 'react'
import type { Filtros } from './lib/filtros'
import type { EntradaHistorial } from './lib/historial'
import type { Analisis } from './lib/tipos'

export type Ruta = 'panel' | 'conciliar' | 'explorador' | 'historial' | 'ayuda'

export interface Contexto {
  analisis: Analisis | null
  historial: EntradaHistorial[]
  filtros: Filtros
  cargandoEjemplo: boolean
  setFiltros: (f: Filtros) => void
  /** Abre el explorador mostrando solo lo que cumple estos filtros. */
  explorar: (f?: Partial<Filtros>) => void
  registrar: (a: Analisis) => void
  abrirGuardado: (id: string) => void
  eliminarGuardado: (id: string) => void
  vaciarHistorial: () => void
  probarEjemplo: () => void
}

export const AppContexto = createContext<Contexto | null>(null)

export function useApp(): Contexto {
  const c = useContext(AppContexto)
  if (!c) throw new Error('useApp necesita AppContexto')
  return c
}

export const ir = (ruta: Ruta) => { window.location.hash = `#/${ruta}` }
