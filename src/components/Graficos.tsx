import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../contexto'
import { ESTADOS, ORDEN_ESTADOS, TIPOS } from '../lib/estados'
import { fmtFecha } from '../lib/formato'
import type { Estado, Resultado, TipoInconsistencia } from '../lib/tipos'

const EJE = { fill: '#a5b6cf', fontSize: 13 }
const GLOBO = {
  contentStyle: { background: '#172742', border: '1px solid #48628a', borderRadius: 7, fontSize: 13 },
  labelStyle: { color: '#e8eef8', fontWeight: 600 },
  itemStyle: { color: '#e8eef8', padding: 0 },
  cursor: { fill: '#ffffff', fillOpacity: 0.05 },
  isAnimationActive: false,
}

export function GraficoTipos({ resultados }: { resultados: Resultado[] }) {
  const { explorar } = useApp()
  const datos = (Object.keys(TIPOS) as TipoInconsistencia[])
    .filter((t) => t !== 'ninguna')
    .map((tipo) => ({ tipo, nombre: TIPOS[tipo].nombre, Registros: resultados.filter((r) => r.tipo === tipo).length }))
    .filter((d) => d.Registros > 0)
    .sort((a, b) => b.Registros - a.Registros)

  return (
    <section className="panel p-5">
      <h2 className="text-[17px] font-semibold">Inconsistencias por tipo</h2>
      {datos.length === 0 ? (
        <p className="py-16 text-center text-suave">No se encontraron inconsistencias.</p>
      ) : (
        <div style={{ height: Math.max(120, datos.length * 38) }} className="mt-4">
          <ResponsiveContainer>
            <BarChart data={datos} layout="vertical" margin={{ left: 0, right: 34, top: 0, bottom: 0 }} barSize={16}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="nombre" width={166} tick={EJE} axisLine={false} tickLine={false} />
              <Tooltip {...GLOBO} />
              <Bar dataKey="Registros" radius={[0, 4, 4, 0]} className="cursor-pointer" isAnimationActive={false}
                onClick={(_, i) => explorar({ tipo: datos[i].tipo })}>
                {datos.map((d) => <Cell key={d.tipo} fill={ESTADOS[TIPOS[d.tipo].estado].color} />)}
                <LabelList dataKey="Registros" position="right" fill="#e8eef8" fontSize={13} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  )
}

type Periodo = { clave: string; nombre: string } & Partial<Record<Estado, number>>

function inicioSemana(iso: string): string {
  const d = new Date(iso)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}

/** Agrupa por día, semana, mes o año según el rango de fechas. */
function agruparPorPeriodo(resultados: Resultado[]) {
  const fechas = resultados.map((r) => r.a?.fecha ?? r.b?.fecha ?? null)
  const validas = fechas.filter((f) => f !== null).sort()
  const sinFecha = fechas.length - validas.length
  if (!validas.length) return { unidad: 'semana', datos: [] as Periodo[], sinFecha }
  const rango = (Date.parse(validas[validas.length - 1]) - Date.parse(validas[0])) / 86_400_000
  const unidad = rango <= 21 ? 'día' : rango <= 183 ? 'semana' : rango <= 1100 ? 'mes' : 'año'
  const clave = (f: string) => (unidad === 'día' ? f : unidad === 'semana' ? inicioSemana(f) : f.slice(0, unidad === 'mes' ? 7 : 4))
  const mapa = new Map<string, Periodo>()
  resultados.forEach((r, i) => {
    const f = fechas[i]
    if (f === null) return
    const k = clave(f)
    const p = mapa.get(k) ?? { clave: k, nombre: k.length === 10 ? fmtFecha(k).slice(0, 5) : k.split('-').reverse().join('/') }
    p[r.estado] = (p[r.estado] ?? 0) + 1
    mapa.set(k, p)
  })
  return { unidad, datos: [...mapa.values()].sort((a, b) => (a.clave < b.clave ? -1 : 1)), sinFecha }
}

export function GraficoPeriodos({ resultados }: { resultados: Resultado[] }) {
  const { unidad, datos, sinFecha } = useMemo(() => agruparPorPeriodo(resultados), [resultados])
  return (
    <section className="panel flex flex-col p-5">
      <h2 className="text-[17px] font-semibold">Resultados por {unidad}</h2>
      <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-suave">
        {ORDEN_ESTADOS.map((e) => (
          <li key={e} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[2px]" style={{ background: ESTADOS[e].color }} />{ESTADOS[e].plural}
          </li>
        ))}
      </ul>
      <div className="mt-3 min-h-60 grow">
        <ResponsiveContainer height="100%" minHeight={240}>
          <BarChart data={datos} margin={{ left: -18, right: 0, top: 4, bottom: 0 }} maxBarSize={26}>
            <CartesianGrid vertical={false} stroke="#233756" />
            <XAxis dataKey="nombre" tick={EJE} axisLine={{ stroke: '#48628a' }} tickLine={false} minTickGap={10} />
            <YAxis allowDecimals={false} tick={EJE} axisLine={false} tickLine={false} />
            <Tooltip {...GLOBO} labelFormatter={(l) => (unidad === 'semana' ? `Semana del ${l}` : String(l))} />
            {ORDEN_ESTADOS.map((e) => (
              <Bar key={e} dataKey={e} name={ESTADOS[e].plural} stackId="r" fill={ESTADOS[e].color}
                stroke="#0f1b30" strokeWidth={1} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {sinFecha > 0 && <p className="mt-2 text-[13px] text-tenue">No incluye {sinFecha} sin fecha legible.</p>}
    </section>
  )
}
