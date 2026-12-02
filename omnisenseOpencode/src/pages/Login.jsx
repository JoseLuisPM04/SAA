import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell.jsx";
import { useAuth } from "../auth.jsx";

const DEMO_EMAIL = "demo@omnisense.io";
const DEMO_PASSWORD = "demo1234";

export default function Login() {
  const { login, supabaseMode } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field) {
    return (e) => {
      setForm((f) => ({ ...f, [field]: e.target.value }));
      if (error) setError("");
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError("Introduce tu correo y tu contraseña.");
      return;
    }
    setBusy(true);
    const result = await login(form.email, form.password);
    if (!result.ok) {
      setError(result.error);
      setBusy(false);
      return;
    }
    navigate("/app");
  }

  function useDemo() {
    setForm({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
    setError("");
  }

  return (
    <AuthShell
      title="Iniciar sesión"
      subtitle="Accede a la sala de control de tu flota."
      footer={
        <>
          ¿No tienes cuenta? <Link to="/register">Crear una ahora</Link>
        </>
      }
    >
      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>Correo</span>
          <input
            type="email"
            autoComplete="email"
            placeholder="tu@empresa.com"
            value={form.email}
            onChange={update("email")}
          />
        </label>
        <label className="field">
          <span>Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={form.password}
            onChange={update("password")}
          />
        </label>

        {error && (
          <p className="form__error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </button>
      </form>

      {!supabaseMode && (
        <div className="demo-box">
          <div>
            <strong>Cuenta local de prueba</strong>
            <span>
              {DEMO_EMAIL} · {DEMO_PASSWORD}
            </span>
          </div>
          <button type="button" className="btn" onClick={useDemo}>
            Rellenar
          </button>
        </div>
      )}
    </AuthShell>
  );
}
