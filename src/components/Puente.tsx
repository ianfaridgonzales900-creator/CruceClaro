import { useApp } from '../contexto'
import { CAUSAS } from '../lib/estados'
import type { Filtros } from '../lib/filtros'
import { fmtMonto, plural } from '../lib/formato'
import { puente, type LineaPuente } from '../lib/motor'
import type { Analisis } from '../lib/tipos'

const FILTRO: Record<LineaPuente['clave'], Partial<Filtros>> = {
  falta_en_b: { tipo: 'falta_en_b' },
  falta_en_a: { tipo: 'falta_en_a' },
  diferencia: { estado: 'diferencia' },
  duplicado: { estado: 'duplicado' },
  tolerancia: { estado: 'conciliado' },
}
const conSigno = (c: number) => `${c > 0 ? '+' : c < 0 ? '−' : ''}${fmtMonto(Math.abs(c))}`

export function Puente({ analisis }: { analisis: Analisis }) {
  const { explorar } = useApp()
  const lineas = puente(analisis.resultados)
  const { totalA, totalB } = analisis.resumen
  const mayor = Math.max(1, ...lineas.map((l) => Math.abs(l.importe)))

  return (
    <section className="panel p-5">
      <h2 className="text-[17px] font-semibold">Por qué no cuadran los totales</h2>
      <p className="mt-1 text-sm text-suave">
        {totalA === totalB ? 'Los totales de ambas fuentes son iguales.' : `Entre las dos fuentes hay ${fmtMonto(Math.abs(totalB - totalA))} de diferencia, que se explica así:`}
      </p>
      <dl className="cifra mt-4 text-sm">
        <div className="flex justify-between gap-4 border-b border-borde pb-2.5 font-semibold"><dt>Total de la fuente A</dt><dd>{fmtMonto(totalA)}</dd></div>
        {lineas.map((l) => (
          <div key={l.clave} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-b border-linea py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_110px]">
            <dt>
              <button onClick={() => explorar(FILTRO[l.clave])} className="text-left underline decoration-borde underline-offset-4 hover:decoration-turquesa">{CAUSAS[l.clave]}</button>
              <span className="block text-[13px] text-tenue">{plural(l.cantidad, 'transacción', 'transacciones')}</span>
            </dt>
            <dd className="relative hidden h-3 sm:block" aria-hidden>
              <span className="absolute inset-y-[-6px] left-1/2 w-px bg-borde" />
              <span className="absolute inset-y-0 rounded-[2px] bg-suave"
                style={{ width: `${(Math.abs(l.importe) / mayor) * 50}%`, [l.importe > 0 ? 'left' : 'right']: '50%' }} />
            </dd>
            <dd className="text-right">{conSigno(l.importe)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 pt-2.5 font-semibold"><dt>Total de la fuente B</dt><dd>{fmtMonto(totalB)}</dd></div>
      </dl>
    </section>
  )
}
