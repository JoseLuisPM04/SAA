import { Link } from "react-router-dom";
import { supabaseConfigured } from "../supabase.js";

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <div className="auth__aside">
        <Link to="/" className="brand brand--link" aria-label="OmniSense, volver al inicio">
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
        <div className="auth__pitch">
          <h2>La sala de control que explica por qué algo va a fallar.</h2>
          <p>
            Telemetría multimodal, verificación neuro-simbólica y validación humana en un mismo
            panel, con tus datos guardados en la nube.
          </p>
        </div>
        <ul className="auth__list">
          <li>Crear activos y verlos en la flota</li>
          <li>Explicaciones XAI y mapas Grad-CAM</li>
          <li>Diseño responsive en cualquier pantalla</li>
        </ul>
      </div>

      <div className="auth__panel">
        <div className="auth__card">
          <Link to="/" className="auth__back">
            ← Volver al inicio
          </Link>
          <span className="badge badge--ghost">
            {supabaseConfigured ? "Supabase" : "MODO LOCAL"}
          </span>
          <h1>{title}</h1>
          <p className="auth__subtitle">{subtitle}</p>
          {children}
          <p className="auth__footer">{footer}</p>
        </div>
      </div>
    </div>
  );
}
