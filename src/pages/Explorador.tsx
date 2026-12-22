import { ArrowDown, ArrowUp, Download, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Campo } from '../components/CargaFuente'
import { Encabezado, InsigniaEstado, SinAnalisis } from '../components/Comunes'
import { useApp } from '../contexto'
import { ESTADOS, ORDEN_ESTADOS, TIPOS } from '../lib/estados'
import { descargarCSV } from '../lib/exportar'
import { filtrar, SIN_FILTROS, type Filtros } from '../lib/filtros'
import { fmtEntero, fmtFecha, fmtMonto } from '../lib/formato'
import type { Estado, Registro, Resultado, TipoInconsistencia } from '../lib/tipos'

const POR_PAGINA = 25
const VACIO: Resultado[] = []

type Columna = 'estado' | 'id' | 'montoA' | 'montoB' | 'fechaA' | 'fechaB'
const COLUMNAS: { clave: Columna; nombre: string; derecha?: boolean; valor: (r: Resultado) => string | number | null }[] = [
  { clave: 'estado', nombre: 'Estado', valor: (r) => ORDEN_ESTADOS.indexOf(r.estado) },
  { clave: 'id', nombre: 'Identificador', valor: (r) => r.a?.id || r.b?.id || null },
  { clave: 'montoA', nombre: 'Monto A', derecha: true, valor: (r) => r.a?.monto ?? null },
  { clave: 'montoB', nombre: 'Monto B', derecha: true, valor: (r) => r.b?.monto ?? null },
  { clave: 'fechaA', nombre: 'Fecha A', valor: (r) => r.a?.fecha ?? null },
  { clave: 'fechaB', nombre: 'Fecha B', valor: (r) => r.b?.fecha ?? null },
]

export function Explorador() {
  const { analisis, filtros, setFiltros } = useApp()
  const [orden, setOrden] = useState<{ col: Columna; asc: boolean } | null>(null)
  const [pagina, setPagina] = useState(0)
  const resultados = analisis?.resultados ?? VACIO

  const visibles = useMemo(() => {
    const lista = filtrar(resultados, filtros)
    if (!orden) return lista
    const { valor } = COLUMNAS.find((c) => c.clave === orden.col)!
    return [...lista].sort((x, y) => {
      const [p, q] = [valor(x), valor(y)]
      if (p === null || q === null) return p === q ? 0 : p === null ? 1 : -1 // lo vacío, siempre al final
      const c = typeof p === 'string' ? p.localeCompare(String(q), 'es', { numeric: true }) : p - Number(q)
      return orden.asc ? c : -c
    })
  }, [resultados, filtros, orden])

  useEffect(() => setPagina(0), [filtros, orden, analisis?.id])

  if (!analisis) {
    return <><Encabezado titulo="Explorador" /><SinAnalisis que="Aquí podrás buscar, filtrar y exportar cada transacción con el motivo de su clasificación." /></>
  }

  const cambiar = (f: Partial<Filtros>) => setFiltros({ ...filtros, ...f })
  const hayFiltros = Object.values(filtros).some((v) => v !== '')
  const paginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA))
  const pag = Math.min(pagina, paginas - 1)
  const trozo = visibles.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA)

  return (
    <>
      <Encabezado titulo="Explorador" acciones={
        <button className="boton boton-principal" disabled={!visibles.length}
          onClick={() => descargarCSV(visibles, hayFiltros ? 'cruceclaro-filtrado.csv' : 'cruceclaro-resultados.csv')}>
          <Download size={17} aria-hidden />{hayFiltros ? `Exportar ${fmtEntero(visibles.length)} filtradas` : 'Exportar CSV'}
        </button>
      }>
        {analisis.nombreA} (A) y {analisis.nombreB} (B){analisis.esEjemplo && ', datos de ejemplo ficticios'}.
      </Encabezado>

      <search className="panel grid grid-cols-2 gap-3 p-4 lg:grid-cols-12">
        <div className="col-span-2 lg:col-span-4">
          <Campo nombre="Buscar">
            <span className="relative">
              <Search size={16} className="absolute top-3 left-3 text-tenue" aria-hidden />
              <input type="search" className="campo pl-9" placeholder="Identificador, monto o motivo" value={filtros.texto} onChange={(e) => cambiar({ texto: e.target.value })} />
            </span>
          </Campo>
        </div>
        <div className="col-span-2 sm:col-span-1 lg:col-span-4">
          <Campo nombre="Estado de conciliación">
            <select className="campo" value={filtros.estado} onChange={(e) => {
              const estado = e.target.value as Estado | ''
              const compatible = !estado || !filtros.tipo || TIPOS[filtros.tipo].estado === estado
              cambiar({ estado, tipo: compatible ? filtros.tipo : '' })
            }}>
              <option value="">Todos</option>{ORDEN_ESTADOS.map((e) => <option key={e} value={e}>{ESTADOS[e].nombre}</option>)}
            </select>
          </Campo>
        </div>
        <div className="col-span-2 sm:col-span-1 lg:col-span-4">
          <Campo nombre="Tipo de inconsistencia">
            <select className="campo" value={filtros.tipo} onChange={(e) => cambiar({ tipo: e.target.value as TipoInconsistencia | '' })}>
              <option value="">Todos</option>
              {(Object.keys(TIPOS) as TipoInconsistencia[]).filter((t) => !filtros.estado || TIPOS[t].estado === filtros.estado)
                .map((t) => <option key={t} value={t}>{TIPOS[t].nombre}</option>)}
            </select>
          </Campo>
        </div>
        <div className="lg:col-span-3"><Campo nombre="Fecha desde"><input type="date" className="campo" value={filtros.desde} max={filtros.hasta || undefined} onChange={(e) => cambiar({ desde: e.target.value })} /></Campo></div>
        <div className="lg:col-span-3"><Campo nombre="Fecha hasta"><input type="date" className="campo" value={filtros.hasta} min={filtros.desde || undefined} onChange={(e) => cambiar({ hasta: e.target.value })} /></Campo></div>
        <div className="lg:col-span-2"><Campo nombre="Monto mínimo"><input type="number" step="0.01" className="campo cifra" value={filtros.min} onChange={(e) => cambiar({ min: e.target.value })} /></Campo></div>
        <div className="lg:col-span-2"><Campo nombre="Monto máximo"><input type="number" step="0.01" className="campo cifra" value={filtros.max} onChange={(e) => cambiar({ max: e.target.value })} /></Campo></div>
        <button className="boton col-span-2 self-end" disabled={!hayFiltros} onClick={() => setFiltros(SIN_FILTROS)}>Quitar filtros</button>
      </search>

      <p role="status" className="cifra mt-5 mb-2.5 text-sm text-suave">{fmtEntero(visibles.length)} de {fmtEntero(resultados.length)} transacciones</p>

      {visibles.length === 0 ? (
        <div className="panel px-6 py-14 text-center">
          <p className="font-semibold">Ninguna transacción cumple estos filtros</p>
          <button className="boton mt-4" onClick={() => setFiltros(SIN_FILTROS)}>Quitar filtros</button>
        </div>
      ) : (
        <>
          <div className="panel hidden overflow-x-auto md:block">
            <table className="cifra w-full text-left text-sm">
              <thead className="bg-alto"><tr>
                {COLUMNAS.map((c) => {
                  const activa = orden?.col === c.clave
                  const Flecha = activa && !orden.asc ? ArrowDown : ArrowUp
                  return (
                    <th key={c.clave} aria-sort={activa ? (orden.asc ? 'ascending' : 'descending') : 'none'} className={`px-4 py-1 font-medium whitespace-nowrap ${c.derecha ? 'text-right' : ''}`}>
                      <button className="inline-flex min-h-9 items-center gap-1 hover:text-turquesa" onClick={() => setOrden({ col: c.clave, asc: activa ? !orden.asc : true })}>
                        {c.nombre}<Flecha size={14} aria-hidden className={activa ? '' : 'opacity-0'} />
                      </button>
                    </th>
                  )
                })}
                <th className="px-4 py-1 font-medium">Motivo</th>
              </tr></thead>
              <tbody>{trozo.map((r) => (
                <tr key={r.n} className="border-t border-linea align-top">
                  <td className="px-4 py-3"><InsigniaEstado estado={r.estado} /></td>
                  <td className="px-4 py-3 whitespace-nowrap"><Identificador r={r} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap"><Monto r={r} lado={r.a} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap"><Monto r={r} lado={r.b} /></td>
                  <td className="px-4 py-3 whitespace-nowrap"><Fecha r={r} lado={r.a} /></td>
                  <td className="px-4 py-3 whitespace-nowrap"><Fecha r={r} lado={r.b} /></td>
                  <td className="min-w-72 px-4 py-3 text-suave">{r.motivo}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>

          <ul className="grid gap-3 md:hidden">{trozo.map((r) => (
            <li key={r.n} className="panel cifra p-4 text-sm">
              <div className="flex flex-wrap justify-between gap-2"><b className="font-semibold"><Identificador r={r} /></b><InsigniaEstado estado={r.estado} /></div>
              <dl className="mt-3 grid grid-cols-[auto_1fr_1fr] gap-x-4 gap-y-1">
                <dt className="text-suave">Fuente A</dt><dd className="text-right"><Monto r={r} lado={r.a} /></dd><dd className="text-right"><Fecha r={r} lado={r.a} /></dd>
                <dt className="text-suave">Fuente B</dt><dd className="text-right"><Monto r={r} lado={r.b} /></dd><dd className="text-right"><Fecha r={r} lado={r.b} /></dd>
              </dl>
              <p className="mt-3 text-suave">{r.motivo}</p>
            </li>
          ))}</ul>

          {paginas > 1 && (
            <nav aria-label="Páginas" className="mt-4 flex items-center justify-between gap-3 text-sm">
              <button className="boton" disabled={pag === 0} onClick={() => setPagina(pag - 1)}>Anterior</button>
              <span className="cifra text-suave">Página {pag + 1} de {fmtEntero(paginas)}</span>
              <button className="boton" disabled={pag >= paginas - 1} onClick={() => setPagina(pag + 1)}>Siguiente</button>
            </nav>
          )}
        </>
      )}
    </>
  )
}

function Identificador({ r }: { r: Resultado }) {
  const [a, b] = [r.a?.id, r.b?.id]
  if (r.tipo === 'identificador') return <>{a}<span className="block font-normal text-suave">B: {b}</span></>
  return <>{a || b || <span className="font-normal text-tenue">Sin identificador</span>}</>
}

/** Resalta el dato que no coincide, y muestra el texto original si no se pudo leer. */
function Monto({ r, lado }: { r: Resultado; lado: Registro | null }) {
  if (!lado) return <span className="text-tenue">—</span>
  if (lado.monto === null) return <span className="text-alerta">{lado.original?.monto || 'vacío'}</span>
  return <span className={r.tipo === 'monto' || r.tipo === 'monto_y_fecha' ? 'font-semibold text-[#ff8dba]' : ''}>{fmtMonto(lado.monto)}</span>
}
function Fecha({ r, lado }: { r: Resultado; lado: Registro | null }) {
  if (!lado) return <span className="text-tenue">—</span>
  if (lado.fecha === null) return <span className="text-alerta">{lado.original?.fecha || 'vacía'}</span>
  return <span className={r.tipo === 'fecha' || r.tipo === 'monto_y_fecha' ? 'font-semibold text-[#ff8dba]' : ''}>{fmtFecha(lado.fecha)}</span>
}
