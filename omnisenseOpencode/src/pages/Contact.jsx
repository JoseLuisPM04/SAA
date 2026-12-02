import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SiteFooter, SiteHeader } from "../components/SiteChrome.jsx";
import { friendlyContactError, sendContactMessage } from "../store.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SUBJECTS = [
  { value: "demo", label: "Solicitar una demo" },
  { value: "piloto", label: "Piloto en planta" },
  { value: "integracion", label: "Integración con mi CMMS" },
  { value: "otro", label: "Otro asunto" },
];

const CHANNELS = [
  {
    k: "Correo",
    value: "hola@omnisense.io",
    href: "mailto:hola@omnisense.io",
    note: "Respondemos en 1–2 días laborables.",
  },
  {
    k: "Teléfono",
    value: "+34 955 000 120",
    href: "tel:+34955000120",
    note: "L–V, 09:00–18:00 CET.",
  },
  {
    k: "Oficina",
    value: "Parque Tecnológico Cartuja, Sevilla",
    note: "Visitas con cita previa.",
  },
];

const INITIAL = {
  name: "",
  email: "",
  company: "",
  subject: "demo",
  message: "",
  consent: false,
};

function validate(values) {
  const next = {};
  if (values.name.trim().length < 2) {
    next.name = "Escribe tu nombre (mínimo 2 caracteres).";
  }
  if (!EMAIL_RE.test(values.email.trim())) {
    next.email = "Introduce un correo válido, por ejemplo nombre@empresa.com.";
  }
  if (values.message.trim().length < 12) {
    next.message = "Cuéntanos algo más (mínimo 12 caracteres).";
  }
  if (!values.consent) {
    next.consent = "Necesitamos tu consentimiento para poder responderte.";
  }
  return next;
}

function Field({ id, label, error, children }) {
  return (
    <div className={`field${error ? " field--invalid" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p className="field__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function a11y(id, error) {
  return error
    ? { "aria-invalid": true, "aria-describedby": `${id}-error` }
    : {};
}

export default function Contact() {
  const baseId = useId();
  const nameId = `${baseId}-name`;
  const emailId = `${baseId}-email`;
  const companyId = `${baseId}-company`;
  const subjectId = `${baseId}-subject`;
  const messageId = `${baseId}-message`;
  const consentId = `${baseId}-consent`;

  const formRef = useRef(null);
  const successRef = useRef(null);
  const [values, setValues] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [status, setStatus] = useState("idle");

  const mailtoHref = useMemo(() => {
    const subject = encodeURIComponent(`Contacto OmniSense · ${values.subject}`);
    const body = encodeURIComponent(
      `Nombre: ${values.name}\nCorreo: ${values.email}\nEmpresa: ${
        values.company || "—"
      }\n\n${values.message}`
    );
    return `mailto:hola@omnisense.io?subject=${subject}&body=${body}`;
  }, [values]);

  useEffect(() => {
    if (status === "sent") successRef.current?.focus();
  }, [status]);

  function update(field) {
    return (event) => {
      const value =
        field === "consent" ? event.target.checked : event.target.value;
      setValues((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
      if (status === "error") {
        setStatus("idle");
        setServerError("");
      }
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => {
        formRef.current
          ?.querySelector('[aria-invalid="true"]')
          ?.focus();
      });
      return;
    }

    setStatus("sending");
    setServerError("");
    try {
      await sendContactMessage(values);
      setStatus("sent");
    } catch (error) {
      setServerError(friendlyContactError(error));
      setStatus("error");
    }
  }

  function resetForm() {
    setValues(INITIAL);
    setErrors({});
    setServerError("");
    setStatus("idle");
    requestAnimationFrame(() => {
      formRef.current?.querySelector("input")?.focus();
    });
  }

  const busy = status === "sending";

  return (
    <div className="site">
      <SiteHeader />

      <main id="contenido" className="contact">
        <section className="contact__hero">
          <span className="badge badge--demo">CONTACTO · DEMO</span>
          <h1>Hablemos de tu planta.</h1>
          <p className="contact__lead">
            Cuéntanos qué activo quieres vigilar y qué decisión necesitas tomar. Te respondemos con
            una propuesta de demo o piloto, sin compromiso.
          </p>
        </section>

        <div className="contact__grid">
          <aside className="contact__aside" aria-label="Datos de contacto">
            <div className="contact__card">
              <h2>Canales directos</h2>
              <ul className="contact__channels">
                {CHANNELS.map((channel) => (
                  <li className="contact__channel" key={channel.k}>
                    <span className="contact__channel-k">{channel.k}</span>
                    {channel.href ? (
                      <a href={channel.href}>{channel.value}</a>
                    ) : (
                      <strong>{channel.value}</strong>
                    )}
                    <span>{channel.note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="contact__card">
              <h2>Qué pasa después</h2>
              <div className="contact__stat">
                <strong>30 min</strong>
                <span>demo guiada</span>
              </div>
              <div className="contact__stat">
                <strong>4–6 sem</strong>
                <span>piloto en planta</span>
              </div>
              <div className="contact__stat">
                <strong>1–2 días</strong>
                <span>primera respuesta</span>
              </div>
            </div>

            <div className="contact__card contact__card--note">
              <p>
                Formulario de demostración. Cada envío se guarda en la tabla{" "}
                <code>contact_messages</code> de Supabase; si aún no existe, te ofrecemos el correo
                directo.
              </p>
            </div>
          </aside>

          <section className="contact__panel" aria-labelledby="contact-form-title">
            <div className="contact__panel-head">
              <span className="contact__step">01 · Cuéntanos</span>
              <h2 id="contact-form-title">Solicita una demo o un piloto</h2>
              <p>Rellena cuatro campos y te escribimos. Nada de formularios eternos.</p>
            </div>

            {status === "sent" ? (
              <div className="contact__success" role="status" aria-live="polite">
                <h2 ref={successRef} tabIndex={-1}>
                  Gracias, {values.name.trim()}.
                </h2>
                <p>
                  Hemos recibido tu mensaje y te escribiremos a{" "}
                  <strong>{values.email.trim()}</strong> en 1–2 días laborables.
                </p>
                <div className="contact__success-actions">
                  <Link className="btn" to="/">
                    Volver al inicio
                  </Link>
                  <button className="btn btn--primary" type="button" onClick={resetForm}>
                    Enviar otro mensaje
                  </button>
                </div>
              </div>
            ) : (
              <form
                ref={formRef}
                className="form contact__form"
                onSubmit={handleSubmit}
                noValidate
                aria-busy={busy}
              >
                <div className="form__row">
                  <Field id={nameId} label="Nombre" error={errors.name}>
                    <input
                      id={nameId}
                      name="name"
                      type="text"
                      autoComplete="name"
                      placeholder="Ada Lovelace"
                      maxLength={80}
                      required
                      value={values.name}
                      onChange={update("name")}
                      {...a11y(nameId, errors.name)}
                    />
                  </Field>
                  <Field id={emailId} label="Correo" error={errors.email}>
                    <input
                      id={emailId}
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      spellCheck={false}
                      placeholder="ada@empresa.com"
                      maxLength={160}
                      required
                      value={values.email}
                      onChange={update("email")}
                      {...a11y(emailId, errors.email)}
                    />
                  </Field>
                </div>

                <div className="form__row">
                  <Field id={companyId} label="Empresa (opcional)" error={errors.company}>
                    <input
                      id={companyId}
                      name="company"
                      type="text"
                      autoComplete="organization"
                      placeholder="Planta Norte"
                      maxLength={120}
                      value={values.company}
                      onChange={update("company")}
                      {...a11y(companyId, errors.company)}
                    />
                  </Field>
                  <Field id={subjectId} label="Asunto" error={errors.subject}>
                    <select
                      id={subjectId}
                      name="subject"
                      value={values.subject}
                      onChange={update("subject")}
                      {...a11y(subjectId, errors.subject)}
                    >
                      {SUBJECTS.map((subject) => (
                        <option value={subject.value} key={subject.value}>
                          {subject.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <Field id={messageId} label="Qué necesitas" error={errors.message}>
                  <textarea
                    id={messageId}
                    name="message"
                    rows={6}
                    autoComplete="off"
                    placeholder="Activo, turno, señal que te preocupa y decisión que quieres tomar…"
                    maxLength={2000}
                    required
                    value={values.message}
                    onChange={update("message")}
                    {...a11y(messageId, errors.message)}
                  />
                </Field>

                <div className={`field field--check${errors.consent ? " field--invalid" : ""}`}>
                  <input
                    id={consentId}
                    name="consent"
                    type="checkbox"
                    checked={values.consent}
                    onChange={update("consent")}
                    required
                    aria-invalid={errors.consent ? true : undefined}
                    aria-describedby={errors.consent ? `${consentId}-error` : undefined}
                  />
                  <label htmlFor={consentId}>
                    Acepto que OmniSense use estos datos únicamente para responder a mi solicitud.
                  </label>
                  {errors.consent ? (
                    <p className="field__error" id={`${consentId}-error`} role="alert">
                      {errors.consent}
                    </p>
                  ) : null}
                </div>

                {status === "error" ? (
                  <div className="contact__error" role="alert">
                    <p>{serverError}</p>
                    <a href={mailtoHref}>Abrir un borrador en mi correo</a>
                  </div>
                ) : null}

                <div className="contact__actions">
                  <button
                    type="submit"
                    className="btn btn--primary btn--lg"
                    disabled={busy}
                  >
                    {busy ? "Enviando…" : "Enviar mensaje"}
                  </button>
                  <span className="contact__actions-note">
                    Sin listas de correo. Sin llamadas frías.
                  </span>
                </div>
              </form>
            )}
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
