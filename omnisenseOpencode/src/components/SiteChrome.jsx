import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth.jsx";

const SECTIONS = [
  { id: "producto", label: "Producto" },
  { id: "como", label: "Cómo funciona" },
  { id: "impacto", label: "Impacto" },
];

function preloadContact() {
  void import("../pages/Contact.jsx");
}

export function Brand() {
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

export function SiteHeader() {
  const { user, isAdmin } = useAuth();
  const { pathname } = useLocation();
  const onHome = pathname === "/";

  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <header className="site-nav">
        <Brand />
        <nav className="site-nav__links" aria-label="Navegación principal">
          {SECTIONS.map((section) =>
            onHome ? (
              <a key={section.id} href={`#${section.id}`}>
                {section.label}
              </a>
            ) : (
              <a key={section.id} href={`/#${section.id}`}>
                {section.label}
              </a>
            )
          )}
          <Link
            to="/contacto"
            onMouseEnter={preloadContact}
            onFocus={preloadContact}
            aria-current={pathname === "/contacto" ? "page" : undefined}
          >
            Contacto
          </Link>
        </nav>
        <div className="site-nav__actions">
          {user ? (
            <>
              <Link className="nav-cta" to="/app">
                Abrir sala de control
              </Link>
              {isAdmin && (
                <Link className="nav-link" to="/admin">
                  Panel de administración
                </Link>
              )}
            </>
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
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-foot">
      <Brand />
      <nav className="site-foot__links" aria-label="Enlaces del pie">
        <Link to="/contacto">Contacto</Link>
        <a href="mailto:hola@omnisense.io">hola@omnisense.io</a>
        <Link to="/login">Acceso</Link>
      </nav>
      <p>
        OmniSense · MVP de demostración. Las lecturas y proyecciones mostradas son{" "}
        <strong>datos simulados</strong>. Las cuentas, los activos y los mensajes de contacto se
        guardan en Supabase.
      </p>
    </footer>
  );
}
