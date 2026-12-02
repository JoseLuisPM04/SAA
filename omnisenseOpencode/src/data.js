// DATOS SIMULADOS (DEMO) - No representan lecturas reales de planta.
// Toda la telemetría de este archivo es sintética y sirve para demostrar la UI.

export const PLANTS = [
  { id: "norte", name: "Planta Norte" },
  { id: "sur", name: "Planta Sur" },
];

export const ASSETS = [
  {
    id: "P-12",
    name: "Bomba centrífuga",
    tag: "P-12",
    line: "Línea de proceso 2",
    status: "warn",
    health: 82,
    sensors: { temp: 71.4, vibration: 6.2, acoustic: 63 },
    limits: { temp: 85, vibration: 4.5, acoustic: 70 },
    anomaly: {
      title: "Desgaste de pista externa de rodamiento",
      confidence: 0.91,
      verified: true,
      reasoning: [
        {
          source: "Sensor · vibración",
          text: "Pico espectral en 148 Hz con armónico 2×BPFO y tendencia creciente en 6 h.",
        },
        {
          source: "Manual del fabricante §7.3",
          text: "Vibración axial admisible < 4.5 mm/s. Lectura actual: 6.2 mm/s.",
        },
        {
          source: "Grafo de conocimiento",
          text: "La firma armónica es compatible con desgaste de pista externa en rodamiento de bolas.",
        },
      ],
    },
    camFocus: { x: 0.62, y: 0.54, r: 0.22 },
    signalSeed: 3,
  },
  {
    id: "M-07",
    name: "Motor de inducción",
    tag: "M-07",
    line: "Línea de extrusión 1",
    status: "warn",
    health: 64,
    sensors: { temp: 88.1, vibration: 4.9, acoustic: 58 },
    limits: { temp: 90, vibration: 4.5, acoustic: 70 },
    anomaly: {
      title: "Sobrecalentamiento de devanado estatórico",
      confidence: 0.78,
      verified: true,
      reasoning: [
        {
          source: "Sensor · térmico",
          text: "Temperatura de carcasa 88.1 °C, +12 % sobre la media de 24 h.",
        },
        {
          source: "Manual del fabricante §4.1",
          text: "Límite de aislamiento clase F: 90 °C en régimen continuo.",
        },
        {
          source: "Grafo de conocimiento",
          text: "Correlación térmica-vibración descarta fallo de rodamiento; se ajusta a sobrecarga eléctrica.",
        },
      ],
    },
    camFocus: { x: 0.44, y: 0.46, r: 0.28 },
    signalSeed: 7,
  },
  {
    id: "C-03",
    name: "Compresor de tornillo",
    tag: "C-03",
    line: "Sala de aire comprimido",
    status: "alarm",
    health: 41,
    sensors: { temp: 104.6, vibration: 8.1, acoustic: 79 },
    limits: { temp: 95, vibration: 6.0, acoustic: 72 },
    anomaly: {
      title: "Fuga en circuito de aceite y degradación de rodamiento",
      confidence: 0.96,
      verified: true,
      reasoning: [
        {
          source: "Sensor · acústico",
          text: "Firma de fricción de banda ancha 79 dB(A) con componente de fuga en 3.1 kHz.",
        },
        {
          source: "Sensor · térmico",
          text: "104.6 °C, por encima del umbral de disparo del manual.",
        },
        {
          source: "Manual del fabricante §9.2",
          text: "Riesgo de agarrotamiento si la temperatura supera 95 °C durante > 10 min.",
        },
      ],
    },
    camFocus: { x: 0.55, y: 0.6, r: 0.26 },
    signalSeed: 11,
  },
  {
    id: "F-21",
    name: "Ventilador axial",
    tag: "F-21",
    line: "Sistema de extracción",
    status: "ok",
    health: 95,
    sensors: { temp: 42.3, vibration: 1.8, acoustic: 51 },
    limits: { temp: 80, vibration: 4.5, acoustic: 70 },
    anomaly: null,
    camFocus: { x: 0.5, y: 0.5, r: 0.3 },
    signalSeed: 5,
  },
  {
    id: "R-05",
    name: "Rodamiento de apoyo",
    tag: "R-05",
    line: "Línea de proceso 2",
    status: "ok",
    health: 88,
    sensors: { temp: 55.7, vibration: 2.6, acoustic: 54 },
    limits: { temp: 80, vibration: 4.5, acoustic: 70 },
    anomaly: null,
    camFocus: { x: 0.5, y: 0.5, r: 0.3 },
    signalSeed: 9,
  },
];

const KPI = [
  { label: "Disponibilidad de planta", value: "+35%", note: "menos paradas no programadas" },
  { label: "Eficiencia energética", value: "-20%", note: "menos consumo operacional" },
  { label: "Meta Zero Harm", value: "0", note: "fallos catastróficos evitados" },
  { label: "EU AI Act", value: "Compliant", note: "trazabilidad y explicabilidad" },
];

export const KPIS = KPI;

export const STATUS_LABEL = {
  ok: "Operativo",
  warn: "Atención",
  alarm: "Alarma",
};

// Genera un número pseudoaleatorio determinista a partir de una semilla.
export function seeded(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

// Ruido pequeño y determinista para animar la telemetría sin datos reales.
export function jitter(base, seed, tick, spread) {
  const n = seeded(seed + tick * 1.37) - 0.5;
  return base + n * spread;
}

// Serie de puntos para la forma de onda de vibración (simulada).
export function waveform(seed, tick, points = 56) {
  return Array.from({ length: points }, (_, i) => {
    const phase = (i + tick * 0.6 + seed) * 0.9;
    const carrier = Math.sin(phase) * 0.55;
    const harmonic = Math.sin(phase * 2.7 + seed) * 0.3;
    const noise = (seeded(seed + i * 3.1 + tick) - 0.5) * 0.35;
    return Math.max(-1, Math.min(1, carrier + harmonic + noise));
  });
}

export function statusFromHealth(health) {
  if (health < 55) return "alarm";
  if (health < 80) return "warn";
  return "ok";
}
