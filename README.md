# CruceClaro

Aplicación web para conciliar transacciones entre dos archivos CSV. Encuentra pagos que faltan, registros duplicados y diferencias de monto o fecha, y explica por qué clasificó cada caso. Todo se procesa en el navegador: los archivos no se envían a ningún servidor.

![Panel de resultados](docs/capturas/panel.png)

## El problema

Comparar las ventas registradas con los movimientos del banco suele hacerse a mano, con filtros y fórmulas de Excel. Es lento y deja pasar errores, sobre todo cuando cada archivo usa sus propias columnas, formatos de fecha y separadores decimales.

CruceClaro hace ese cruce en segundos y entrega una lista de casos por revisar, cada uno con su motivo. Está pensada para pequeñas empresas, áreas administrativas y equipos de análisis de datos.

## Funcionalidades

- **Carga de dos CSV** con vista previa, propuesta automática de columnas y validación de archivos vacíos o incorrectos. Reconoce el separador, la codificación, el orden de las fechas y el separador decimal de cada archivo.
- **Motor de conciliación** por identificador y, si no alcanza, por fecha y monto. Acepta tolerancias de monto y de días.
- **Panel** con total de transacciones, conciliadas, pendientes, duplicados, diferencias y porcentaje de conciliación, además de gráficos y un desglose de por qué no cuadran los totales.
- **Explorador** con búsqueda, orden y filtros por estado, tipo de inconsistencia, fecha y monto.
- **Exportación a CSV** de todos los resultados o solo de los filtrados.
- **Historial** de los últimos 20 análisis en `localStorage`.
- **Interfaz en español**, adaptada a móvil, tableta y escritorio.

![Explorador de inconsistencias](docs/capturas/explorador.png)

![Carga de archivos y elección de columnas](docs/capturas/conciliar.png)

## Cómo clasifica los registros

| Estado | Cuándo se asigna |
| --- | --- |
| Conciliado | Está en ambas fuentes y coincide, o la diferencia está dentro de la tolerancia (el motivo lo indica). |
| Pendiente | Está en una sola fuente, o hay varias parejas posibles y no se puede saber cuál es la correcta. |
| Con diferencia | Está en ambas fuentes, pero cambia el monto, la fecha o el identificador, o un dato no se pudo leer. |
| Duplicado | El identificador se repite. Una copia se concilia y las sobrantes se marcan. |

Algunas decisiones de diseño:

- Los montos se guardan como enteros en centésimas, para evitar errores de coma flotante.
- Cada registro de entrada aparece exactamente una vez en el resultado. Las pruebas lo verifican con lotes aleatorios.
- Ante una coincidencia ambigua, el motor no adivina: deja los registros pendientes y explica el motivo.
- Dos registros con la misma fecha y monto, pero identificadores distintos, no se dan por conciliados: se marcan para confirmar.
- El porcentaje es transacciones conciliadas ÷ total. Un par A–B cuenta como una transacción, igual que un registro sin par.

## Tecnologías

React, TypeScript, Vite, Tailwind CSS, Recharts, PapaParse y Vitest.

## Instalación

Necesitas [Node.js](https://nodejs.org) 22.12 o superior.

```bash
npm install
npm run dev
```

Abre la dirección que aparece en la terminal, normalmente `http://localhost:5173`.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Inicia el entorno de desarrollo |
| `npm test` | Ejecuta las pruebas |
| `npm run build` | Comprueba los tipos y compila para producción en `dist/` |
| `npm run preview` | Sirve la versión compilada |
| `npm run datos` | Vuelve a generar los CSV de ejemplo |

## Archivos de ejemplo

Pulsa **Probar con datos de ejemplo** para ver un análisis completo. Para probar la carga manual, usa los archivos de [`public/ejemplos`](public/ejemplos):

1. En **Conciliar archivos**, carga `ventas_sistema.csv` en la fuente A y `movimientos_banco.csv` en la fuente B.
2. Comprueba las columnas propuestas y pulsa **Conciliar**.

Debes obtener 175 transacciones: 137 conciliadas, 15 pendientes, 16 con diferencias y 7 duplicados (78.3 %). Los datos son ficticios, y cada archivo usa a propósito un formato distinto de fecha, separador y decimales.

## Estructura

```
src/
  lib/          Lectura de CSV, normalización, motor, filtros, exportación e historial
  components/   Carga de archivos, gráficos y tira del cruce
  pages/        Panel, Conciliar, Explorador, Historial y Ayuda
tests/          Pruebas del motor y de la lectura de datos
scripts/        Generador de los datos de ejemplo
public/ejemplos CSV ficticios
```

## Despliegue en Vercel

Importa el repositorio en Vercel. `vercel.json` ya define el framework y las cabeceras de seguridad; no se necesitan variables de entorno.

## Límites conocidos

- Lee CSV, no archivos de Excel, de hasta 25 MB y con la cabecera en la primera fila.
- El monto debe estar en una sola columna; no une cargos y abonos separados.
- No convierte monedas e ignora la hora de las fechas.
- El historial vive en el navegador: se pierde al borrar los datos del sitio.
