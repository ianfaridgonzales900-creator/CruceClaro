import { Download } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { BotonEjemplo, Encabezado, ICONOS, SinAnalisis } from '../components/Comunes'
import { Puente } from '../components/Puente'
import { TiraCruce } from '../components/TiraCruce'
import { useApp } from '../contexto'
import { ESTADOS } from '../lib/estados'
import { descargarCSV } from '../lib/exportar'
import { fmtEntero, fmtMomento, fmtPorcentaje } from '../lib/formato'
import type { Estado } from '../lib/tipos'

// Recharts es la dependencia más pesada: se descarga solo al ver resultados.
const GraficoPeriodos = lazy(() => import('../components/Graficos').then((m) => ({ default: m.GraficoPeriodos })))
const GraficoTipos = lazy(() => import('../components/Graficos').then((m) => ({ default: m.GraficoTipos })))

export function Panel() {
  const { analisis, explorar } = useApp()
  if (!analisis) {
    return (
      <>
        <Encabezado titulo="Panel">Compara dos archivos CSV y encuentra qué pagos faltan, cuáles se repiten y dónde no coinciden los datos.</Encabezado>
        <SinAnalisis que="Carga los dos archivos que quieres comparar, o mira primero cómo funciona con datos ficticios." />
      </>
    )
  }
  const { resumen: s, resultados } = analisis
  const tarjetas: { estado: Estado; nombre: string; valor: number; detalle: string }[] = [
    { estado: 'conciliado', nombre: 'Conciliadas', valor: s.conciliadas, detalle: 'Coinciden en ambas fuentes' },
    { estado: 'pendiente', nombre: 'Pendientes', valor: s.pendientes, detalle: 'Están en una sola fuente' },
    { estado: 'diferencia', nombre: 'Diferencias detectadas', valor: s.diferencias, detalle: 'Monto, fecha o código no coincide' },
    { estado: 'duplicado', nombre: 'Registros duplicados', valor: s.duplicados, detalle: 'El identificador se repite' },
  ]

  return (
    <>
      <Encabezado titulo="Panel" acciones={
        <>
          {!analisis.esEjemplo && <BotonEjemplo />}
          <button className="boton" onClick={() => descargarCSV(resultados, 'cruceclaro-resultados.csv')}><Download size={17} aria-hidden />Exportar CSV</button>
          <a className="boton boton-principal" href="#/conciliar">Conciliar archivos</a>
        </>
      }>
        <span className="break-words">Fuente A: <b className="font-semibold text-tinta">{analisis.nombreA}</b>. Fuente B: <b className="font-semibold text-tinta">{analisis.nombreB}</b>.</span>
        <span className="block text-sm">{fmtMomento(analisis.creado)}{analisis.esEjemplo && ' (datos de ejemplo ficticios)'}</span>
      </Encabezado>

      {analisis.avisos.length > 0 && (
        <ul role="status" className="mb-5 grid gap-1 rounded-lg border border-pendiente bg-panel px-4 py-3 text-sm">
          {analisis.avisos.map((a) => <li key={a}>{a}</li>)}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-[1.25fr_1.25fr_1fr_1fr]">
        <div className="panel col-span-2 grid content-between gap-4 p-5 lg:row-span-2">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div>
              <h2 className="text-sm text-suave">Porcentaje de conciliación</h2>
              <p className="cifra mt-1 text-[56px] leading-none font-bold tracking-tight">{fmtPorcentaje(s.porcentaje)}</p>
            </div>
            <div>
              <h2 className="text-sm text-suave">Transacciones analizadas</h2>
              <p className="cifra mt-1 text-[32px] leading-none font-bold tracking-tight">{fmtEntero(s.total)}</p>
            </div>
          </div>
          <div className="h-2.5 overflow-hidden rounded-[3px] bg-linea" aria-hidden>
            <div className="h-full bg-conciliado" style={{ width: `${s.porcentaje}%` }} />
          </div>
          <p className="text-sm text-suave">
            Se leyeron {fmtEntero(s.registrosA)} registros en A y {fmtEntero(s.registrosB)} en B. Un par A–B cuenta como una transacción, igual que un registro sin par.
          </p>
        </div>
        {tarjetas.map(({ estado, nombre, valor, detalle }) => {
          const Icono = ICONOS[estado]
          return (
            <button key={estado} onClick={() => explorar({ estado })} className="panel p-4 text-left hover:border-borde">
              <span className="flex items-start justify-between gap-2 text-sm text-suave">{nombre}<Icono size={18} color={ESTADOS[estado].color} aria-hidden className="shrink-0" /></span>
              <span className="cifra mt-1.5 block text-[30px] leading-none font-bold tracking-tight">{fmtEntero(valor)}</span>
              <span className="mt-2 block text-[13px] leading-snug text-tenue">{detalle}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-4"><TiraCruce key={analisis.id} resultados={resultados} /></div>
      <div className="mt-4 grid min-h-80 gap-4 lg:grid-cols-2">
        <Suspense fallback={<p className="p-5 text-sm text-suave">Cargando gráficos…</p>}>
          <GraficoPeriodos resultados={resultados} />
          <GraficoTipos resultados={resultados} />
        </Suspense>
      </div>
      <div className="mt-4"><Puente analisis={analisis} /></div>
    </>
  )
}
