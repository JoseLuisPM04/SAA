import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import {
  fetchContacts,
  updateContactStatus,
  friendlyContactAdminError,
} from "../store.js";

const STATUS_LABEL = {
  nuevo: "Nuevo",
  leido: "Leído",
  archivado: "Archivado",
};

const STATUS_CLASS = {
  nuevo: "badge--nuevo",
  leido: "badge--leido",
  archivado: "badge--archivado",
};

const SUBJECT_LABEL = {
  demo: "Demo",
  piloto: "Piloto",
  integracion: "Integración",
  otro: "Otro",
};

function formatDate(isoString) {
  try {
    return new Date(isoString).toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return isoString;
  }
}

function StatusBadge({ status }) {
  return (
    <span className={`badge ${STATUS_CLASS[status] || "badge--ghost"}`}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

function SubjectBadge({ subject }) {
  return (
    <span className="badge badge--ghost subject-badge">
      {SUBJECT_LABEL[subject] || subject}
    </span>
  );
}

function ContactCard({ contact, onUpdateStatus, onView }) {
  const [updating, setUpdating] = useState(false);

  async function handleStatusChange(newStatus) {
    if (contact.status === newStatus) return;
    setUpdating(true);
    try {
      await onUpdateStatus(contact.id, newStatus);
    } catch (error) {
      console.error("Error updating status:", error);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <article className="contact-card" role="listitem">
      <div className="contact-card__header">
        <div className="contact-card__meta">
          <h3 className="contact-card__name">{contact.name}</h3>
          <span className="contact-card__email">{contact.email}</span>
        </div>
        <div className="contact-card__badges">
          <StatusBadge status={contact.status} />
          <SubjectBadge subject={contact.subject} />
        </div>
      </div>

      <div className="contact-card__details">
        {contact.company && (
          <div className="contact-card__detail">
            <span className="contact-card__label">Empresa</span>
            <span className="contact-card__value">{contact.company}</span>
          </div>
        )}
        <div className="contact-card__detail">
          <span className="contact-card__label">Fecha</span>
          <span className="contact-card__value">{formatDate(contact.date)}</span>
        </div>
      </div>

      <div className="contact-card__message">
        <span className="contact-card__label">Mensaje</span>
        <p className="contact-card__text">{contact.message}</p>
      </div>

      <div className="contact-card__actions">
        <div className="contact-card__status">
          <label htmlFor={`status-${contact.id}`} className="visually-hidden">
            Estado
          </label>
          <select
            id={`status-${contact.id}`}
            value={contact.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            disabled={updating}
            className="status-select"
            aria-label={`Cambiar estado de ${contact.name}`}
          >
            <option value="nuevo">Nuevo</option>
            <option value="leido">Leído</option>
            <option value="archivado">Archivado</option>
          </select>
          {updating && <span className="status-updating" aria-live="polite">Guardando…</span>}
        </div>
        <button
          type="button"
          className="btn btn--sm btn--primary"
          onClick={() => onView(contact)}
          aria-label={`Ver detalle de ${contact.name}`}
        >
          Ver detalle
        </button>
      </div>
    </article>
  );
}

function ContactModal({ contact, onClose }) {
  if (!contact) return null;

  return (
    <div className="modal" role="presentation" onClick={onClose}>
      <div
        className="modal__card modal__card--lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <div>
            <h2 id="modal-title">Detalle del mensaje</h2>
            <p>Información completa del formulario de contacto</p>
          </div>
          <button
            type="button"
            className="modal__close"
            aria-label="Cerrar"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="modal__body">
          <dl className="contact-detail">
            <div>
              <dt>Nombre</dt>
              <dd>{contact.name}</dd>
            </div>
            <div>
              <dt>Correo</dt>
              <dd>{contact.email}</dd>
            </div>
            <div>
              <dt>Empresa</dt>
              <dd>{contact.company || "—"}</dd>
            </div>
            <div>
              <dt>Asunto</dt>
              <dd><SubjectBadge subject={contact.subject} /></dd>
            </div>
            <div>
              <dt>Fecha</dt>
              <dd>{formatDate(contact.date)}</dd>
            </div>
            <div>
              <dt>Estado</dt>
              <dd><StatusBadge status={contact.status} /></dd>
            </div>
            <div className="contact-detail__message">
              <dt>Mensaje</dt>
              <dd>{contact.message}</dd>
            </div>
          </dl>
        </div>

        <div className="modal__actions">
          <button type="button" className="btn" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { user, loading: authLoading, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedContact, setSelectedContact] = useState(null);

  // Verificar acceso de admin
  useEffect(() => {
    if (!authLoading && !isAdmin) {
      navigate("/");
    }
  }, [authLoading, isAdmin, navigate]);

  // Cargar contactos
  useEffect(() => {
    if (!isAdmin) return;

    let active = true;
    setLoading(true);
    setError("");

    fetchContacts()
      .then((list) => {
        if (!active) return;
        setContacts(list);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(friendlyContactAdminError(err));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

  async function handleUpdateStatus(contactId, newStatus) {
    try {
      const updated = await updateContactStatus(contactId, newStatus);
      setContacts((prev) =>
        prev.map((c) => (c.id === contactId ? updated : c))
      );
    } catch (err) {
      setError(friendlyContactAdminError(err));
      // Recargar para sincronizar estado real
      const list = await fetchContacts();
      setContacts(list);
    }
  }

  function handleLogout() {
    logout();
    navigate("/");
  }

  if (authLoading || loading) {
    return (
      <div className="admin-dashboard">
        <header className="admin-header">
          <div className="admin-header__brand">
            <Link to="/" className="brand__mark brand__mark--link" aria-label="Volver al inicio">
              <span />
              <span />
              <span />
            </Link>
            <div className="brand__text">
              <strong>OmniSense</strong>
              <span>panel de administración</span>
            </div>
          </div>
          <div className="admin-header__user">
            <span>{user?.name}</span>
            <button type="button" className="btn btn--sm" onClick={handleLogout}>
              Salir
            </button>
          </div>
        </header>
        <main className="admin-main">
          <div className="admin-loading" role="status">Cargando mensajes…</div>
        </main>
      </div>
    );
  }

  if (!isAdmin) {
    return null; // El useEffect ya redirige
  }

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <div className="admin-header__brand">
          <Link to="/" className="brand__mark brand__mark--link" aria-label="Volver al inicio">
            <span />
            <span />
            <span />
          </Link>
          <div className="brand__text">
            <strong>OmniSense</strong>
            <span>panel de administración</span>
          </div>
        </div>
        <div className="admin-header__user">
          <span>{user?.name}</span>
          <button type="button" className="btn btn--sm" onClick={handleLogout}>
            Salir
          </button>
        </div>
      </header>

      <main className="admin-main">
        <div className="admin-container">
          <div className="admin-panel">
            <div className="panel-head">
              <h1>Mensajes de contacto</h1>
              <span className="count">{contacts.length} mensajes</span>
            </div>

            {error && (
              <div className="banner banner--error" role="alert">
                <span>{error}</span>
                <button
                  type="button"
                  className="banner__close"
                  aria-label="Cerrar aviso"
                  onClick={() => setError("")}
                >
                  ×
                </button>
              </div>
            )}

            {contacts.length === 0 ? (
              <div className="admin-empty" role="status">
                <p>No hay mensajes de contacto registrados.</p>
                <p className="admin-empty__note">
                  Los formularios enviados desde la página de contacto aparecerán aquí.
                </p>
              </div>
            ) : (
              <div className="contacts-grid" role="list" aria-label="Lista de contactos">
                {contacts.map((contact) => (
                  <ContactCard
                    key={contact.id}
                    contact={contact}
                    onUpdateStatus={handleUpdateStatus}
                    onView={setSelectedContact}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <ContactModal contact={selectedContact} onClose={() => setSelectedContact(null)} />
    </div>
  );
}