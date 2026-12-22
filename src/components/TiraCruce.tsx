import { useApp } from '../contexto'
import { ESTADOS, ORDEN_ESTADOS } from '../lib/estados'
import { fmtMonto, plural } from '../lib/formato'
import type { Resultado } from '../lib/tipos'

const MAXIMO = 420

/**
 * Cada transacción es una marca. La mitad superior es la fuente A y la inferior,
 * la B: una marca completa está en ambas; media marca, solo en una.
 */
export function TiraCruce({ resultados }: { resultados: Resultado[] }) {
  const { explorar } = useApp()
  const total = resultados.length
  const cuenta = ORDEN_ESTADOS.map((e) => [e, resultados.filter((r) => r.estado === e).length] as const)
  const porMarcas = total <= MAXIMO

  return (
    <section className="panel p-5" aria-labelledby="titulo-tira">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="titulo-tira" className="text-[17px] font-semibold">El cruce, transacción por transacción</h2>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-suave">
          {cuenta.map(([e, n]) => (
            <li key={e} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[2px]" style={{ background: ESTADOS[e].color }} />
              {ESTADOS[e].plural} <span className="cifra text-tinta">{n}</span>
            </li>
          ))}
        </ul>
      </div>

      {porMarcas ? (
        <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
          <div className="grid grid-rows-2 items-center text-[13px] text-suave"><span>Fuente A</span><span>Fuente B</span></div>
          <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Marcas del cruce">
          <svg className="barrido h-24 w-full" style={{ minWidth: total * 5 }} viewBox={`0 0 ${total * 10} 100`} preserveAspectRatio="none" role="img"
            aria-label={`${plural(total, 'transacción', 'transacciones')} por fecha: ${cuenta.map(([e, n]) => `${n} ${ESTADOS[e].plural.toLowerCase()}`).join(', ')}`}>
            {resultados.map((r, i) => {
              const color = ESTADOS[r.estado].color
              const partida = r.a && r.b && r.estado !== 'conciliado'
              return (
                <g key={r.n} className="cursor-pointer hover:brightness-150"
                  onClick={() => explorar({ texto: r.a?.id || r.b?.id || '', estado: r.estado })}>
                  <title>{`${r.a?.id || r.b?.id || 'Sin identificador'}: ${ESTADOS[r.estado].nombre}. A ${fmtMonto(r.a?.monto)}, B ${fmtMonto(r.b?.monto)}`}</title>
                  <rect x={i * 10} width={10} height={100} fill="transparent" />
                  {r.a && r.b && !partida && <rect x={i * 10 + 1.5} width={7} height={100} fill={color} />}
                  {r.a && (partida || !r.b) && <rect x={i * 10 + 1.5} width={7} height={46} fill={color} />}
                  {r.b && (partida || !r.a) && <rect x={i * 10 + 1.5} y={54} width={7} height={46} fill={color} />}
                </g>
              )
            })}
          </svg>
          </div>
          <p className="col-start-2 mt-2.5 text-[13px] text-tenue">
            En orden de fecha. Una marca entera coincide en ambas fuentes; una partida tiene diferencias, y media marca existe solo en una.
          </p>
        </div>
      ) : (
        <div className="barrido mt-4 flex h-14 gap-0.5 overflow-hidden rounded-md">
          {cuenta.filter(([, n]) => n > 0).map(([e, n]) => (
            <button key={e} title={`${ESTADOS[e].plural}: ${n}`} aria-label={`Ver ${ESTADOS[e].plural.toLowerCase()}: ${n}`}
              onClick={() => explorar({ estado: e })} className="min-w-1" style={{ background: ESTADOS[e].color, flexGrow: n, flexBasis: 0 }} />
          ))}
        </div>
      )}
    </section>
  )
}
