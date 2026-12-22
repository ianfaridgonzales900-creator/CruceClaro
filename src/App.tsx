import { BookOpen, GitCompareArrows, History, LayoutDashboard, TableProperties, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { AppContexto, ir, type Contexto, type Ruta } from './contexto'
import { analizarEjemplo } from './lib/analizar'
import { SIN_FILTROS, type Filtros } from './lib/filtros'
import * as almacen from './lib/historial'
import type { Analisis } from './lib/tipos'
import { Ayuda } from './pages/Ayuda'
import { Conciliar } from './pages/Conciliar'
import { Explorador } from './pages/Explorador'
import { Historial } from './pages/Historial'
import { Panel } from './pages/Panel'

const MENU: { ruta: Ruta; nombre: string; corto: string; Icono: typeof History }[] = [
  { ruta: 'panel', nombre: 'Panel', corto: 'Panel', Icono: LayoutDashboard },
  { ruta: 'conciliar', nombre: 'Conciliar archivos', corto: 'Conciliar', Icono: GitCompareArrows },
  { ruta: 'explorador', nombre: 'Explorador', corto: 'Explorar', Icono: TableProperties },
  { ruta: 'historial', nombre: 'Historial', corto: 'Historial', Icono: History },
  { ruta: 'ayuda', nombre: 'Ayuda', corto: 'Ayuda', Icono: BookOpen },
]

const leerRuta = (): Ruta => {
  const r = window.location.hash.replace(/^#\/?/, '')
  return MENU.find((m) => m.ruta === r)?.ruta ?? 'panel'
}

export function App() {
  const [ruta, setRuta] = useState<Ruta>(leerRuta)
  const [historial, setHistorial] = useState(almacen.listar)
  const [analisis, setAnalisis] = useState<Analisis | null>(() => {
    const ultimo = almacen.listar().find((e) => e.conDetalle)
    return ultimo ? almacen.abrir(ultimo.id) : null
  })
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS)
  const [aviso, setAviso] = useState('')
  const [cargandoEjemplo, setCargandoEjemplo] = useState(false)

  useEffect(() => {
    const cambiar = () => {
      setRuta(leerRuta())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', cambiar)
    return () => window.removeEventListener('hashchange', cambiar)
  }, [])

  useEffect(() => {
    document.title = `${MENU.find((m) => m.ruta === ruta)!.nombre} | CruceClaro`
  }, [ruta])

  const valor = useMemo<Contexto>(() => {
    const registrar = (a: Analisis) => {
      const guardado = almacen.guardar(a)
      setHistorial(almacen.listar())
      setAnalisis(a)
      setFiltros(SIN_FILTROS)
      setAviso(
        guardado === 'completo' ? ''
          : guardado === 'resumen'
            ? 'El análisis es muy grande para guardar su detalle. En el historial quedarán solo los indicadores; exporta el CSV si necesitas conservarlo.'
            : 'El navegador no permitió guardar este análisis en el historial. Exporta el CSV si necesitas conservarlo.',
      )
      ir('panel')
    }
    return {
      analisis, historial, filtros, setFiltros, registrar, cargandoEjemplo,
      explorar: (f = {}) => {
        setFiltros({ ...SIN_FILTROS, ...f })
        ir('explorador')
      },
      abrirGuardado: (id) => {
        const a = almacen.abrir(id)
        if (!a) return setAviso('No se encontró el detalle de este análisis. Vuelve a conciliar los archivos.')
        setAnalisis(a)
        setFiltros(SIN_FILTROS)
        ir('panel')
      },
      eliminarGuardado: (id) => {
        almacen.eliminar(id)
        setHistorial(almacen.listar())
        setAnalisis((a) => (a?.id === id ? null : a))
      },
      vaciarHistorial: () => {
        almacen.vaciar()
        setHistorial([])
        setAnalisis(null)
      },
      probarEjemplo: () => {
        setCargandoEjemplo(true)
        analizarEjemplo()
          .then(registrar)
          .catch((e: unknown) => setAviso(e instanceof Error ? e.message : 'No se pudo ejecutar el ejemplo.'))
          .finally(() => setCargandoEjemplo(false))
      },
    }
  }, [analisis, historial, filtros, cargandoEjemplo])

  const Pagina = { panel: Panel, conciliar: () => null, explorador: Explorador, historial: Historial, ayuda: Ayuda }[ruta]

  return (
    <AppContexto value={valor}>
      <div className="lg:grid lg:grid-cols-[224px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col border-r border-linea bg-panel px-3 py-5 lg:flex">
          <Marca />
          <nav aria-label="Principal" className="mt-8 grid gap-1">
            {MENU.map(({ ruta: r, nombre, Icono }) => (
              <a key={r} href={`#/${r}`} aria-current={r === ruta ? 'page' : undefined}
                className="flex min-h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-suave hover:text-tinta aria-[current=page]:bg-alto aria-[current=page]:text-tinta">
                <Icono size={18} aria-hidden className={r === ruta ? 'text-turquesa' : ''} />
                {nombre}
              </a>
            ))}
          </nav>
          <p className="mt-auto px-3 text-[13px] leading-snug text-tenue">Tus archivos se procesan en este navegador y no se envían a ningún servidor.</p>
        </aside>

        <header className="flex h-14 items-center border-b border-linea bg-panel px-4 lg:hidden"><Marca /></header>

        <main className="mx-auto w-full max-w-[1240px] px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-16">
          {aviso && (
            <div role="alert" className="mb-5 flex items-start gap-3 rounded-lg border border-pendiente bg-panel px-4 py-3 text-sm">
              <p className="grow">{aviso}</p>
              <button onClick={() => setAviso('')} aria-label="Cerrar aviso" className="-m-2 p-2"><X size={18} /></button>
            </div>
          )}
          {/* Conciliar sigue montada para no perder los archivos al cambiar de sección. */}
          <div hidden={ruta !== 'conciliar'}><Conciliar /></div>
          {ruta !== 'conciliar' && <Pagina />}
        </main>

        <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-linea bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden">
          {MENU.map(({ ruta: r, corto, Icono }) => (
            <a key={r} href={`#/${r}`} aria-current={r === ruta ? 'page' : undefined}
              className="grid min-h-15 content-center justify-items-center gap-1 text-xs font-medium text-suave aria-[current=page]:text-turquesa">
              <Icono size={20} aria-hidden />
              {corto}
            </a>
          ))}
        </nav>
      </div>
    </AppContexto>
  )
}

function Marca() {
  return (
    <a href="#/panel" className="flex items-center gap-2.5 px-2 text-[19px] font-bold tracking-tight">
      <svg viewBox="0 0 20 18" className="h-[18px] w-5" aria-hidden>
        <rect width="4" height="18" rx="1" className="fill-turquesa" />
        <rect x="8" width="4" height="8" rx="1" className="fill-tinta" />
        <rect x="16" width="4" height="18" rx="1" className="fill-turquesa" />
      </svg>
      CruceClaro
    </a>
  )
}
