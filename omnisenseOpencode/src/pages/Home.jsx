import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { KPIS, STATUS_LABEL, jitter, statusFromHealth, waveform } from "../data.js";
import { HealthGauge, Waveform } from "../components/Instruments.jsx";
import { useAuth } from "../auth.jsx";
import { fetchPreviewAsset } from "../store.js";

function Brand() {
  return (
    <Link to="/" className="brand brand--link" aria-label="OmniSense, ir al inicio">
      <span className="brand__mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className="brand__text">
        <strong>OmniSense</strong>
        <span>mantenimiento predictivo · inspección multimodal</span>
      </span>
    </Link>
  );
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

// Vista previa viva de la sala de control. El activo llega de Supabase
// (fila con data.preview = true); no se usan valores fijos en el cliente.
function LivePreview({ asset, state = "loading" }) {
  const reducedMotion = usePrefersReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1400);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  const wave = useMemo(
    () => waveform(asset?.signalSeed ?? 1, tick),
    [asset, tick]
  );

  if (!asset) {
    return (
      <div className="preview" aria-label="Vista previa de la sala de control">
        <div className="preview__head">
          <span className="preview__dot" aria-hidden="true" />
          <span>sala-de-control · demo</span>
          <span className="preview__badge">SIMULADO</span>
        </div>
        <div className="preview__state">
          <span className="preview__state-kicker">Vista previa pública</span>
          <strong>
            {state === "loading"
              ? "Cargando datos desde Supabase…"
              : "No se pudo cargar la vista previa."}
          </strong>
          <p>
            {state === "loading"
              ? "Leyendo el activo de demostración alojado en Supabase."
              : "Revisa la conexión o ejecuta la política de lectura pública descrita en docs/supabase.sql."}
          </p>
        </div>
      </div>
    );
  }

  const status = statusFromHealth(asset.health);
  const temp = jitter(asset.sensors.temp, asset.signalSeed, tick, 0.6);
  const vib = jitter(asset.sensors.vibration, asset.signalSeed + 1, tick, 0.25);
  const aco = jitter(asset.sensors.acoustic, asset.signalSeed + 2, tick, 1.2);

  return (
    <div className="preview" aria-label="Vista previa de la sala de control con datos de demostración">
      <div className="preview__head">
        <span className="preview__dot" aria-hidden="true" />
        <span>sala-de-control · demo</span>
        <span className="preview__badge">SIMULADO</span>
      </div>

      <div className="preview__asset">
        <div>
          <span className="preview__tag">{asset.tag}</span>
          <span className="preview__name">{asset.name}</span>
        </div>
        <span className={`pill pill--${status}`}>
          <span className={`dot dot--${status}`} aria-hidden="true" />
          {STATUS_LABEL[status]}
        </span>
      </div>

      <div className="preview__body">
        <div className="preview__gauge">
          <HealthGauge value={asset.health} status={status} />
          <span className="gauge-card__label">Índice de salud</span>
        </div>
        <div className="preview__readouts">
          <div className="preview__readout">
            <span>Temperatura</span>
            <strong>{temp.toFixed(1)}°C</strong>
            <em className={temp > asset.limits.temp ? "is-over" : undefined}>
              límite {asset.limits.temp}°C
            </em>
          </div>
          <div className="preview__readout">
            <span>Vibración</span>
            <strong>{vib.toFixed(1)} mm/s</strong>
            <em>límite {asset.limits.vibration}</em>
          </div>
          <div className="preview__readout">
            <span>Acústico</span>
            <strong>{Math.round(aco)} dB(A)</strong>
            <em>límite {asset.limits.acoustic}</em>
          </div>
        </div>
      </div>

      <div className="preview__wave">
        <Waveform points={wave} color="var(--amber)" />
      </div>

      {asset.anomaly ? (
        <div className="preview__verdict">
          <span className="verdict__kicker">Anomalía verificada por el grafo</span>
          <strong>{asset.anomaly.title}</strong>
          <span className="preview__conf">
            confianza {Math.round(asset.anomaly.confidence * 100)}%
          </span>
        </div>
      ) : (
        <div className="preview__verdict">
          <span className="verdict__kicker">Sin anomalías verificadas</span>
          <strong>Activo dentro de parámetros nominales</strong>
          <span className="preview__conf">salud {asset.health}/100</span>
        </div>
      )}
    </div>
  );
}

const FEATURES = [
  {
    k: "Señal",
    title: "Fusión multimodal",
    text: "Temperatura, vibración, ruido acústico y vídeo industrial se combinan en una sola lectura coherente del activo.",
  },
  {
    k: "Grafo",
    title: "Razonamiento neuro-simbólico",
    text: "Un grafo de conocimiento cruza las señales con manuales del fabricante y reglas de ingeniería para verificar cada fallo.",
  },
  {
    k: "Explicación",
    title: "Explicabilidad XAI",
    text: "Cada veredicto viene con su cadena de razonamiento y un mapa Grad-CAM que muestra dónde mira el modelo.",
  },
  {
    k: "Humano",
    title: "Humano en el bucle",
    text: "El técnico valida o descarta cada intervención. La corrección vuelve al sistema en forma de dato etiquetado.",
  },
];

const STEPS = [
  {
    title: "Señal",
    text: "Los sensores del activo alimentan la telemetría en tiempo real (simulada en esta demo).",
  },
  {
    title: "Verificación",
    text: "El grafo contrasta la firma detectada con límites y manuales antes de emitir una anomalía.",
  },
  {
    title: "Decisión",
    text: "El equipo recibe la explicación, confirma la lectura y genera la orden de intervención.",
  },
];

export default function Home() {
  const { user } = useAuth();
  const [preview, setPreview] = useState(null);
  const [previewState, setPreviewState] = useState("loading");

  useEffect(() => {
    let active = true;
    fetchPreviewAsset()
      .then((asset) => {
        if (!active) return;
        setPreview(asset);
        setPreviewState(asset ? "ready" : "empty");
      })
      .catch(() => {
        if (active) setPreviewState("error");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="site">
      <header className="site-nav">
        <Brand />
        <nav className="site-nav__links" aria-label="Navegación principal">
          <a href="#producto">Producto</a>
          <a href="#como">Cómo funciona</a>
          <a href="#impacto">Impacto</a>
        </nav>
        <div className="site-nav__actions">
          {user ? (
            <Link className="nav-cta" to="/app">
              Abrir sala de control
            </Link>
          ) : (
            <>
              <Link className="nav-link" to="/login">
                Iniciar sesión
              </Link>
              <Link className="nav-cta" to="/register">
                Crear cuenta
              </Link>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero__copy">
            <span className="badge badge--demo">DEMO · DATOS SIMULADOS</span>
            <h1>
              Detecta el fallo
              <br />
              antes de que pare
              <br />
              <span className="hero__accent">la planta.</span>
            </h1>
            <p className="hero__lead">
              OmniSense combina sensores multimodales, razonamiento neuro-simbólico y explicabilidad
              para anticipar fallos en maquinaria crítica — con el técnico siempre al mando de la
              decisión.
            </p>
            <div className="hero__cta">
              <Link className="btn btn--primary btn--lg" to={user ? "/app" : "/register"}>
                {user ? "Entrar a la sala de control" : "Empezar la demo"}
              </Link>
              <Link className="btn btn--lg" to="/login">
                Ya tengo cuenta
              </Link>
            </div>
            <ul className="hero__points">
              <li>Sin instalar nada</li>
              <li>Cuentas y datos en Supabase</li>
              <li>Responsive en móvil y escritorio</li>
            </ul>
          </div>
          <div className="hero__visual">
            <LivePreview asset={preview} state={previewState} />
          </div>
        </section>

        <section id="producto" className="section">
          <div className="section__head">
            <h2>Un panel que explica sus propias conclusiones</h2>
            <p>
              No es solo un umbral que salta. Cada alerta se justifica con evidencia de sensores,
              límites del fabricante y reglas de ingeniería.
            </p>
          </div>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <article className="feature" key={f.k}>
                <span className="feature__k">{f.k}</span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="como" className="section how">
          <div className="section__head">
            <h2>Del sensor a la orden de trabajo, en tres pasos</h2>
            <p>Un bucle cerrado donde la persona valida cada decisión del sistema.</p>
          </div>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li className="step" key={s.title}>
                <span className="step__num">{i + 1}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="impacto" className="section kpi-band">
          <div className="section__head">
            <h2>Objetivos del programa piloto</h2>
            <p>Métricas objetivo del dossier técnico, mostradas aquí como proyección simulada.</p>
          </div>
          <div className="kpi-band__grid">
            {KPIS.map((k) => (
              <div className="kpi-band__item" key={k.label}>
                <span className="kpi-band__value">{k.value}</span>
                <span className="kpi-band__label">{k.label}</span>
                <span className="kpi-band__note">{k.note}</span>
              </div>
            ))}
          </div>
          <p className="kpi-band__disclaimer">
            Proyecciones <strong>simuladas</strong> con fines de demostración. No son resultados
            medidos en planta.
          </p>
        </section>

        <section className="section final-cta">
          <div>
            <h2>Entra y crea tu propia flota de activos</h2>
            <p>
              Inicia sesión, explora la sala de control y añade activos nuevos para ver cómo se
              integran en la flota.
            </p>
          </div>
          <div className="final-cta__actions">
            <Link className="btn btn--primary btn--lg" to={user ? "/app" : "/register"}>
              {user ? "Abrir sala de control" : "Crear cuenta demo"}
            </Link>
            <Link className="btn btn--lg" to="/login">
              Iniciar sesión
            </Link>
          </div>
        </section>
      </main>

      <footer className="site-foot">
        <Brand />
        <p>
          OmniSense · MVP de demostración. Las lecturas y proyecciones mostradas son{" "}
          <strong>datos simulados</strong>. Las cuentas y los activos se guardan en Supabase.
        </p>
      </footer>
    </div>
  );
}
