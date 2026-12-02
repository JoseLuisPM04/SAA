const STATUS_COLOR = {
  ok: "var(--ok)",
  warn: "var(--amber)",
  alarm: "var(--alarm)",
};

// Medidor radial de salud del activo (0-100).
export function HealthGauge({ value, status }) {
  const radius = 54;
  const circumference = Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const dash = (clamped / 100) * circumference;
  const color = STATUS_COLOR[status] || "var(--cyan)";

  return (
    <div className="gauge" role="img" aria-label={`Salud del activo ${clamped} sobre 100`}>
      <svg viewBox="0 0 160 96" className="gauge__svg">
        <path
          d="M 26 84 A 54 54 0 0 1 134 84"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 26 84 A 54 54 0 0 1 134 84"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          className="gauge__arc"
        />
      </svg>
      <div className="gauge__readout">
        <span className="gauge__value">{Math.round(clamped)}</span>
        <span className="gauge__unit">/ 100</span>
      </div>
    </div>
  );
}

// Forma de onda en vivo de vibración (simulada).
export function Waveform({ points, color = "var(--cyan)" }) {
  const w = 320;
  const h = 100;
  const step = w / (points.length - 1);
  const path = points
    .map((p, i) => {
      const x = i * step;
      const y = h / 2 - p * (h / 2 - 6);
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="waveform" preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" y1={h / 2} x2={w} y2={h / 2} stroke="var(--line)" strokeWidth="1" />
      <path d={path} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

// Mini serie para tendencias.
export function Sparkline({ points, color = "var(--cyan)" }) {
  const w = 120;
  const h = 28;
  const max = Math.max(...points, 0.001);
  const min = Math.min(...points);
  const span = max - min || 1;
  const step = w / (points.length - 1 || 1);
  const path = points
    .map((p, i) => {
      const x = i * step;
      const y = h - ((p - min) / span) * (h - 4) - 2;
      return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="sparkline" preserveAspectRatio="none" aria-hidden="true">
      <path d={path} fill="none" stroke={color} strokeWidth="1.4" />
    </svg>
  );
}

// Esquema de máquina con mapa de calor (Grad-CAM simulado).
export function HeatMap({ focus, status }) {
  const color = STATUS_COLOR[status];
  return (
    <svg viewBox="0 0 240 150" className="heatmap" role="img" aria-label="Mapa de calor simulado sobre esquema de la máquina">
      <defs>
        <radialGradient id="heat" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.85" />
          <stop offset="55%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="1" y="1" width="238" height="148" rx="4" fill="var(--panel-2)" stroke="var(--line)" />
      <circle cx="52" cy="75" r="34" fill="none" stroke="var(--line-strong)" strokeWidth="2" />
      <circle cx="52" cy="75" r="16" fill="none" stroke="var(--line-strong)" strokeWidth="2" />
      <rect x="86" y="55" width="72" height="40" fill="none" stroke="var(--line-strong)" strokeWidth="2" />
      <rect x="158" y="63" width="46" height="24" fill="none" stroke="var(--line-strong)" strokeWidth="2" />
      <line x1="20" y1="125" x2="220" y2="125" stroke="var(--line)" strokeWidth="2" />
      <circle cx={focus.x * 240} cy={focus.y * 150} r={focus.r * 240} fill="url(#heat)" />
      <circle
        cx={focus.x * 240}
        cy={focus.y * 150}
        r={focus.r * 240}
        fill="none"
        stroke={color}
        strokeWidth="1"
        strokeDasharray="3 4"
      />
    </svg>
  );
}
