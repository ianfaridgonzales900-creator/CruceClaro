import type { ReactNode } from 'react'
import { BotonEjemplo, Encabezado, InsigniaEstado } from '../components/Comunes'
import { EJEMPLOS } from '../lib/analizar'
import type { Estado } from '../lib/tipos'

const SIGNIFICADO: [Estado, string][] = [
  ['conciliado', 'Está en ambas fuentes y los datos coinciden. Si se aceptó una diferencia por la tolerancia o se cruzó sin identificador, el motivo lo dice.'],
  ['pendiente', 'Está en una sola fuente, o hay varias parejas posibles y no se puede saber cuál es la correcta.'],
  ['diferencia', 'Está en ambas fuentes, pero cambia el monto, la fecha o el identificador, o algún dato no se pudo leer.'],
  ['duplicado', 'El identificador se repite. Una copia se concilia y las sobrantes se marcan como duplicadas.'],
]

export function Ayuda() {
  return (
    <>
      <Encabezado titulo="Ayuda" acciones={<BotonEjemplo />}>Cómo preparar los archivos, cómo se comparan y qué significa cada resultado.</Encabezado>
      <div className="grid max-w-[76ch] gap-9">
        <Tema titulo="Hacer una conciliación">
          <ol className="list-decimal space-y-1.5 pl-5 marker:text-turquesa">
            <li>En <a className="underline underline-offset-4" href="#/conciliar">Conciliar archivos</a>, carga un CSV en cada fuente.</li>
            <li>Confirma las columnas de identificador, fecha y monto. Se proponen según su nombre.</li>
            <li>Si lo necesitas, define cuánta diferencia de monto o de días aceptas.</li>
            <li>Pulsa Conciliar. Verás los indicadores y podrás revisar cada caso en el explorador.</li>
          </ol>
        </Tema>
        <Tema titulo="Qué archivos se pueden usar">
          <p>CSV con una cabecera en la primera fila, separados por coma, punto y coma o tabulación, de hasta 25 MB. Si tienes un Excel, usa Guardar como y elige CSV.</p>
          <p>Cada fuente puede tener su propio formato: se reconocen fechas como 05/09/2026, 2026-09-05 o 5-set-26, y montos como 1,234.50, 1.234,50, S/ 80 o (45.10). La hora se ignora.</p>
          <p>El monto debe estar en una sola columna. Si tu banco separa cargos y abonos, únelos antes. No se convierten monedas.</p>
        </Tema>
        <Tema titulo="Qué significa cada estado">
          <dl className="grid gap-4">{SIGNIFICADO.map(([e, t]) => (
            <div key={e} className="grid gap-1 sm:grid-cols-[150px_1fr]"><dt className="text-tinta"><InsigniaEstado estado={e} /></dt><dd>{t}</dd></div>
          ))}</dl>
        </Tema>
        <Tema titulo="Cómo se decide">
          <p>Primero se cruzan los registros con el mismo identificador, sin distinguir mayúsculas ni espacios. Si se repite, se emparejan antes las copias más parecidas.</p>
          <p>Lo que queda se busca por fecha y monto exactos, y luego por monto y fecha cercana si aceptaste días de diferencia. Solo se empareja cuando no hay dudas: ante varias opciones, los registros quedan pendientes y el motivo lo explica.</p>
          <p>El porcentaje de conciliación es el número de transacciones conciliadas entre el total. Un par A–B cuenta como una transacción, igual que cada registro sin par.</p>
        </Tema>
        <Tema titulo="Archivos de ejemplo">
          <p>Son ficticios y contienen todos los casos. Puedes descargarlos para probar la carga manual:</p>
          <p className="flex flex-wrap gap-3 pt-1">{EJEMPLOS.map((n) => <a key={n} className="boton" href={`${import.meta.env.BASE_URL}ejemplos/${n}`} download>{n}</a>)}</p>
        </Tema>
        <Tema titulo="Privacidad">
          <p>Los archivos se leen y comparan en tu navegador; no se envían a ningún servidor. El historial se guarda en este equipo: vacíalo si lo compartes con otras personas.</p>
        </Tema>
      </div>
    </>
  )
}

function Tema({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section><h2 className="mb-2.5 text-xl font-semibold tracking-tight">{titulo}</h2><div className="grid gap-2.5 text-suave">{children}</div></section>
}
