/**
 * Supuestos, limitaciones y referencias de Método, transcritos de docs/assumptions.md y
 * docs/references.md con notación tipográfica (β, σ_ln, ·, −, ≤, 10⁻³, K⁻¹, √). contenido.test.ts
 * comprueba que coinciden con esos documentos: si cambian, la prueba falla.
 *
 * Marcas dentro del texto: `código` en mono, **negrita** y [B], [S] o [D] como etiqueta.
 */

export type TipoEtiqueta = 'B' | 'S' | 'D'

export interface Etiqueta {
  tipo: TipoEtiqueta
  /** Matiz, como en "B cualitativo, S cuantitativo". */
  matiz?: string
}

export interface Supuesto {
  titulo: string
  etiquetas: Etiqueta[]
  texto: string
}

export interface Limitacion {
  titulo: string
  texto: string
}

export interface Referencia {
  id: string
  autores: string | null
  /** En cursiva; null si la obra no lo destaca (R10, una tesis). */
  titulo: string | null
  fuente: string
  enlace: string | null
  uso: string
}

export const TEXTO_ETIQUETA: Record<TipoEtiqueta, string> = {
  B: 'respaldado por bibliografía',
  S: 'supuesto o simplificación',
  D: 'decisión de diseño',
}

export const SUPUESTOS: Supuesto[] = [
  {
    titulo: 'Recinto',
    etiquetas: [{ tipo: 'S' }],
    texto: 'nave industrial de 20×20 m, techo a 5 m, receptor a 1 m de altura (`dz = 4 m`).',
  },
  {
    titulo: 'Geometría y FOV',
    etiquetas: [{ tipo: 'D' }],
    texto:
      'en el baseline (E0, E3, E4) se usa `FOV = 60°`. En los barridos que alcanzan `d = 9 m` (E1, E2, E5, E6), la calibración (Etapa 3) mostró que el ángulo de incidencia a `d = 9 m` es `63.6° > 60°`, por lo que `FOV = 60°` corta la línea de vista geométricamente. Siguiendo R13, en E1, E2, E5 y E6 se usa `FOV = 90°`. Para que ampliar el FOV no resulte gratuito, la fotocorriente ambiental escala con el ángulo sólido proyectado: `I_bg(FOV) = I_bg,ref · (sin(FOV) / sin(60°))²` (`scale_i_bg_with_fov: true`).',
  },
  {
    titulo: 'Polvo',
    etiquetas: [{ tipo: 'B' }, { tipo: 'S' }],
    texto:
      'atenuación exponencial de Beer-Lambert `exp(−β · d)`. En E1, E5 y E6 se usa el modo estocástico `lognormal` (`σ_ln = 0.35`) [S] para que la métrica de `outage` capture fluctuaciones de concentración y no sea binaria; en E2/Wi-Fi se usa `fixed` para aislar la curva de alcance. Se omite la componente dispersada [D] (respaldado por R4 para enlaces cortos a 1 Mb/s).',
  },
  {
    titulo: 'Bloqueo',
    etiquetas: [{ tipo: 'S' }],
    texto:
      'evento binario Bernoulli con probabilidad `p_b` en `[0, 0.3]` que anula la ganancia LOS (produciendo `BER = 0.5` durante el bloqueo, por lo que `BER_promedio ≈ 0.5 · p_b`; la métrica informativa para bloqueo es el **outage**, no el BER).',
  },
  {
    titulo: 'Temperatura',
    etiquetas: [
      { tipo: 'B', matiz: 'cualitativo' },
      { tipo: 'S', matiz: 'cuantitativo' },
    ],
    texto:
      'modelo lineal `P_t(T_j) = P_t,25 · [1 − k_T · (T_j − 25)]` con `T_j = T_a + R_th · P_disip`, `R_th = 20 K/W`, `P_disip = 3 W`, `k_T = 0.003 K⁻¹`. R14 provee solo orden de magnitud para LEDs RGB; se presenta E4 como análisis de sensibilidad.',
  },
  {
    titulo: 'Modulación',
    etiquetas: [{ tipo: 'D' }],
    texto:
      'OOK-NRZ sin codificación de canal ni ecualización (`Rb = 1 Mb/s < ~3 MHz` de R10), con `P_t` como potencia óptica promedio (niveles `0` y `2 · P_t`), umbral `I_1 / 2` y `BER = Q(√SNR)`.',
  },
]

export const LIMITACIONES: Limitacion[] = [
  {
    titulo: 'Sin mediciones experimentales',
    texto: 'los resultados provienen de un modelo simplificado y no equivalen a mediciones en planta real.',
  },
  {
    titulo: 'Fenómenos omitidos',
    texto:
      'multitrayecto/reflexiones en paredes, dispersión de Mie explícita, ISI por ancho de banda del LED, turbulencia térmica, ensuciamiento progresivo de lentes y movimiento continuo del receptor.',
  },
  {
    titulo: 'Parámetros barridos',
    texto: '`β`, `p_b`, `T_a` e `I_bg` son hipótesis paramétricas, no datos medidos de una fábrica específica.',
  },
  {
    titulo: 'Comparación parcial con Wi-Fi 5 GHz',
    texto:
      'el modelo RF (R13 / Perahia & Stacey con `σ_shad = 4.0 dB` [S]) no incluye interferencia electromagnética industrial (EMI), ventaja clave del VLC según R11, y el polvo no afecta a la banda de 5 GHz.',
  },
  {
    titulo: 'Validación Monte Carlo',
    texto:
      'comparte el supuesto gaussiano del ruido, por lo que valida la implementación numérica del código OOK, no el modelo físico del canal.',
  },
  {
    titulo: 'Umbral de operación',
    texto: '`BER ≤ 10⁻³` es una convención de enlace utilizable [S].',
  },
]

export const REFERENCIAS: Referencia[] = [
  {
    id: 'R1',
    autores: 'Komine y Nakagawa',
    titulo: 'Fundamental analysis for VLC system using LED lights',
    fuente: 'IEEE Trans. Consumer Electron. 50(1), 2004',
    enlace: 'https://doi.org/10.1109/TCE.2004.1277847',
    uso: 'Modelo base LED Lambertiano y canal LOS',
  },
  {
    id: 'R2',
    autores: 'Kahn y Barry',
    titulo: 'Wireless Infrared Communications',
    fuente: 'Proc. IEEE 85(2), 1997',
    enlace: 'https://doi.org/10.1109/5.554222',
    uso: 'Canal IM/DD y ruido shot por luz ambiental dominante',
  },
  {
    id: 'R3',
    autores: null,
    titulo: 'Enhanced VLC Channel Model for Underground Mining Environments Considering a 3D Dust Particle Distribution Model',
    fuente: 'Sensors 22(7):2483, 2022',
    enlace: 'https://doi.org/10.3390/s22072483',
    uso: 'Polvo, BER y extinción por Beer-Lambert',
  },
  {
    id: 'R4',
    autores: null,
    titulo: 'A VLC Channel Model for Underground Mining Environments With Scattering and Shadowing',
    fuente: 'IEEE Access 8, 2020',
    enlace: 'https://ieeexplore.ieee.org/document/9222015',
    uso: 'Justificación para omitir componente dispersada en enlace corto a 1 Mb/s',
  },
  {
    id: 'R5',
    autores: null,
    titulo: 'Characteristic Study of VLC and Influence of Coal Dust Particles in Underground Coal Mines',
    fuente: 'Electronics 10(8):883, 2021',
    enlace: 'https://www.mdpi.com/2079-9292/10/8/883',
    uso: 'Contexto Mie y visibilidad',
  },
  {
    id: 'R6',
    autores: 'Schneider et al.',
    titulo: 'Impact of industrial environments on VLC',
    fuente: 'Opt. Express 29, 16087, 2021',
    enlace: 'https://pubmed.ncbi.nlm.nih.gov/34154179/',
    uso: 'Efectos industriales, incluido polvo',
  },
  {
    id: 'R7',
    autores: 'Tong et al.',
    titulo: 'Channel Characteristics and Link Adaption for VLC in an Industrial Scenario',
    fuente: 'Sensors 23(7):3442, 2023',
    enlace: 'https://doi.org/10.3390/s23073442',
    uso: 'Canal industrial con maquinaria',
  },
  {
    id: 'R8',
    autores: null,
    titulo: 'VLC for Industrial Applications—Challenges and Potentials',
    fuente: 'Electronics 9(12):2157, 2020',
    enlace: 'https://www.mdpi.com/2079-9292/9/12/2157',
    uso: 'Contexto industrial y discusión cualitativa',
  },
  {
    id: 'R9',
    autores: 'Vargas Romero y Linnartz',
    titulo: 'Impact of the IR LED temperature on the throughput of OWC links',
    fuente: 'Proc. SPIE 12415, 2023',
    enlace: 'https://doi.org/10.1117/12.2655048',
    uso: 'Degradación de potencia y eficiencia LED por temperatura',
  },
  {
    id: 'R10',
    autores: 'Ahfayd',
    titulo: null,
    fuente: 'Tesis Univ. de Huddersfield, 2019',
    enlace: 'https://eprints.hud.ac.uk/id/eprint/35200/',
    uso: 'Ancho de banda típico de LED blanco (~3 MHz > 1 Mb/s)',
  },
  {
    id: 'R11',
    autores: null,
    titulo: 'Channel Characterization and Comparison in Industrial Scenario from Sub-6 GHz to Visible Light Bands for 6G',
    fuente: 'Photonics 12(3):257, 2025',
    enlace: 'https://www.mdpi.com/2304-6732/12/3/257',
    uso: 'Contexto RF vs. VLC industrial (EMI no modelada)',
  },
  {
    id: 'R12',
    autores: null,
    titulo: 'Dust-induced signal fluctuation model for FSO',
    fuente: 'Technologies 13(7):288, 2025',
    enlace: 'https://www.mdpi.com/2227-7080/13/7/288',
    uso: 'Distribución Beta alternativa para polvo estocástico',
  },
  {
    id: 'R13',
    autores: 'Nor',
    titulo: 'Access point selection in beyond 5G hybrid MmWave/Wi-Fi/Li-Fi network',
    fuente: 'Physical Communication 46, 2021',
    enlace: 'https://doi.org/10.1016/j.phycom.2021.101299',
    uso: 'Parámetros típicos LOS (FOV 90°, R=0.53 A/W, n=1.5), modelo Wi-Fi 5 GHz (dos pendientes, quiebre 5 m, exp. 3.5)',
  },
  {
    id: 'R14',
    autores: 'Tugcu',
    titulo: 'Mitigation red-shift effect in multi-color LEDs-based VLC with signal-dependent noise',
    fuente: 'Physical Communication 69, 2025',
    enlace: 'https://doi.org/10.1016/j.phycom.2025.102601',
    uso: 'Orden de magnitud térmico k_T (~0.0025–0.0057 K⁻¹)',
  },
  {
    id: 'R15',
    autores: 'Wu, Safari y Haas',
    titulo: 'Access point selection for hybrid Li-Fi and Wi-Fi networks',
    fuente: 'IEEE Trans. Commun. 65(12), 2017',
    enlace: 'https://doi.org/10.1109/TCOMM.2017.2740211',
    uso: 'Fuente original de las ecuaciones de R13',
  },
  {
    id: 'R16',
    autores: 'Perahia y Stacey',
    titulo: 'Next Generation Wireless LANs: 802.11n and 802.11ac',
    fuente: 'Cambridge Univ. Press (ref. [31] de R13)',
    enlace: null,
    uso: 'Modelo indoor 5 GHz; Nor (2021) no reporta el valor numérico de shadowing, por lo que se adopta `4.0 dB` [S] como valor típico dentro del rango indoor (3–5 dB)',
  },
]
