import { Trash2 } from 'lucide-react'
import { BotonEjemplo, Encabezado } from '../components/Comunes'
import { useApp } from '../contexto'
import { fmtMomento, fmtPorcentaje, plural } from '../lib/formato'

export function Historial() {
  const { historial, analisis, abrirGuardado, eliminarGuardado, vaciarHistorial } = useApp()
  return (
    <>
      <Encabezado titulo="Historial" acciones={historial.length > 0 && (
        <button className="boton" onClick={() => { if (window.confirm('¿Eliminar todos los análisis guardados? No se pueden recuperar.')) vaciarHistorial() }}>Vaciar historial</button>
      )}>
        Se conservan los últimos 20 análisis, solo en este navegador. Si borras los datos del sitio, se pierden.
      </Encabezado>
      {historial.length === 0 ? (
        <div className="panel px-6 py-14 text-center">
          <h2 className="text-xl font-semibold">Aún no has guardado ningún análisis</h2>
          <p className="mt-2 text-suave">Cada conciliación que ejecutes aparecerá aquí.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3"><a href="#/conciliar" className="boton boton-principal">Conciliar archivos</a><BotonEjemplo /></div>
        </div>
      ) : (
        <ul className="panel divide-y divide-linea">
          {historial.map((h) => {
            const s = h.resumen
            return (
              <li key={h.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-3 p-4 md:grid-cols-[minmax(0,1fr)_100px_250px_auto]">
                <div className="min-w-0">
                  <p className="font-medium break-words">{h.nombreA} y {h.nombreB}</p>
                  <p className="text-[13px] text-tenue">{fmtMomento(h.creado)}{h.esEjemplo && ', datos de ejemplo'}{analisis?.id === h.id && ', abierto ahora'}</p>
                </div>
                <p className="cifra text-right text-xl font-bold">{fmtPorcentaje(s.porcentaje)}</p>
                <p className="cifra text-[13px] text-suave max-md:col-span-2">
                  {plural(s.total, 'transacción', 'transacciones')}: {plural(s.pendientes, 'pendiente', 'pendientes')}, {plural(s.diferencias, 'diferencia', 'diferencias')}, {plural(s.duplicados, 'duplicado', 'duplicados')}
                </p>
                <div className="flex gap-2 max-md:col-span-2">
                  <button className="boton" disabled={!h.conDetalle} title={h.conDetalle ? undefined : 'Solo se guardaron los indicadores'} onClick={() => abrirGuardado(h.id)}>Abrir</button>
                  <button className="boton px-3" aria-label={`Eliminar el análisis de ${h.nombreA} y ${h.nombreB}`} onClick={() => { if (window.confirm('¿Eliminar este análisis? No se puede recuperar.')) eliminarGuardado(h.id) }}><Trash2 size={17} /></button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
