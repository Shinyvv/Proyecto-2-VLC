/**
 * has-hover, dependencia de Plotly, lee la variable `global`, que solo existe en Node. Se apunta a
 * globalThis antes de cargar Plotly: plotly.ts importa este módulo el primero.
 */

const ambito = globalThis as typeof globalThis & { global?: typeof globalThis }
ambito.global ??= globalThis

export {}
