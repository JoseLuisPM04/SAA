import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell.jsx";
import { useAuth } from "../auth.jsx";

export default function Register() {
  const { register, supabaseMode } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field) {
    return (e) => {
      setForm((f) => ({ ...f, [field]: e.target.value }));
      if (error) setError("");
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setNotice("");
    if (form.name.trim().length < 2) {
      setError("Escribe tu nombre (al menos 2 caracteres).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Introduce un correo electrónico válido.");
      return;
    }
    if (form.password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    setBusy(true);
    const result = await register(form);
    if (!result.ok) {
      setError(result.error);
      setBusy(false);
      return;
    }
    if (result.needsConfirm) {
      setNotice(
        "Cuenta creada. Te hemos enviado un correo para confirmarla antes de iniciar sesión."
      );
      setBusy(false);
      return;
    }
    navigate("/app");
  }

  return (
    <AuthShell
      title="Crear cuenta"
      subtitle="Crea tu cuenta y empieza a gestionar tu flota."
      footer={
        <>
          ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
        </>
      }
    >
      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>Nombre</span>
          <input
            type="text"
            autoComplete="name"
            placeholder="Tu nombre"
            value={form.name}
            onChange={update("name")}
          />
        </label>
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
            autoComplete="new-password"
            placeholder="Mínimo 6 caracteres"
            value={form.password}
            onChange={update("password")}
          />
        </label>

        {error && (
          <p className="form__error" role="alert">
            {error}
          </p>
        )}

        {notice && (
          <p className="form__notice" role="status">
            {notice}
          </p>
        )}

        <button
          type="submit"
          className="btn btn--primary btn--lg btn--block"
          disabled={busy}
        >
          {busy ? "Creando cuenta…" : "Crear cuenta y entrar"}
        </button>
      </form>

      <p className="auth__note">
        {supabaseMode
          ? "Tu cuenta y tus activos se guardan de forma segura en Supabase."
          : "Modo local: la cuenta se guarda solo en este navegador. No uses credenciales reales."}
      </p>
    </AuthShell>
  );
}
