import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  KPIS,
  PLANTS,
  STATUS_LABEL,
  jitter,
  statusFromHealth,
  waveform,
} from "../data.js";
import { HealthGauge, HeatMap, Sparkline, Waveform } from "../components/Instruments.jsx";
import { useAuth } from "../auth.jsx";
import {
  editAsset,
  fetchAssets,
  friendlyDataError,
  insertAsset,
  makeAsset,
  removeAsset,
  updateAsset,
} from "../store.js";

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

function SensorTile({ label, value, unit, limit, seed, tick, fraction, accent }) {
  const trend = useMemo(
    () => Array.from({ length: 18 }, (_, i) => jitter(fraction, seed + i, tick * 0.4, 0.16)),
    [fraction, seed, tick]
  );
  const over = fraction > 1;

  return (
    <div className="tile">
      <div className="tile__top">
        <span className="tile__label">{label}</span>
        <span className={`tile__value ${over ? "is-over" : ""}`}>
          {value}
          <span className="tile__unit">{unit}</span>
        </span>
      </div>
      <Sparkline points={trend} color={over ? "var(--alarm)" : accent} />
      <div className="tile__footer">
        <span>límite {limit}{unit}</span>
        <span>{Math.round(fraction * 100)}%</span>
      </div>
      <div className="tile__bar">
        <span
          className={`tile__fill ${over ? "is-over" : ""}`}
          style={{ width: `${Math.min(100, fraction * 100)}%` }}
        />
      </div>
    </div>
  );
}

function AssetDialog({ mode, initial, onClose, onSave }) {
  const editing = mode === "edit";
  const [form, setForm] = useState({
    name: initial?.name || "",
    tag: initial?.tag || "",
    line: initial?.line || "",
    plant: initial?.plant || PLANTS[0].id,
    level: initial?.status || "warn",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape" && !busy) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  function update(field) {
    return (e) => {
      setForm((f) => ({ ...f, [field]: e.target.value }));
      if (error) setError("");
    };
  }

  async function submit(e) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setError("Pon un nombre al activo (mínimo 2 caracteres).");
      return;
    }
    if (!form.tag.trim()) {
      setError("El identificador / tag es obligatorio (p. ej. P-14).");
      return;
    }
    setBusy(true);
    const result = await onSave(form);
    if (result?.error) {
      setError(result.error);
      setBusy(false);
    }
  }

  return (
    <div className="modal" role="presentation" onClick={busy ? undefined : onClose}>
      <div
        className="modal__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="asset-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <div>
            <h2 id="asset-dialog-title">{editing ? "Editar activo" : "Nuevo activo"}</h2>
            <p>
              {editing
                ? "Actualiza los datos del activo; los cambios se guardan en tu cuenta."
                : "Se añadirá a tu flota y se guardará en tu cuenta."}
            </p>
          </div>
          <button
            type="button"
            className="modal__close"
            aria-label="Cerrar"
            onClick={onClose}
            disabled={busy}
          >
            ×
          </button>
        </div>

        <form className="form" onSubmit={submit} noValidate>
          <div className="form__row">
            <label className="field">
              <span>Nombre</span>
              <input
                type="text"
                placeholder="Bomba centrífuga"
                value={form.name}
                onChange={update("name")}
                autoFocus
              />
            </label>
            <label className="field">
              <span>Tag</span>
              <input
                type="text"
                placeholder="P-14"
                value={form.tag}
                onChange={update("tag")}
              />
            </label>
          </div>

          <label className="field">
            <span>Línea / ubicación</span>
            <input
              type="text"
              placeholder="Línea de proceso 3"
              value={form.line}
              onChange={update("line")}
            />
          </label>

          <div className="form__row">
            <label className="field">
              <span>Planta</span>
              <select value={form.plant} onChange={update("plant")}>
                {PLANTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Estado</span>
              <select value={form.level} onChange={update("level")}>
                <option value="ok">Operativo</option>
                <option value="warn">Atención</option>
                <option value="alarm">Alarma</option>
              </select>
            </label>
          </div>

          {error && (
            <p className="form__error" role="alert">
              {error}
            </p>
          )}

          <div className="modal__actions">
            <button type="button" className="btn" onClick={onClose} disabled={busy}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? "Guardando…" : editing ? "Guardar cambios" : "Crear activo"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ConfirmDialog({ asset, onClose, onConfirm, busy }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape" && !busy) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  return (
    <div className="modal" role="presentation" onClick={busy ? undefined : onClose}>
      <div
        className="modal__card modal__card--sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal__head">
          <div>
            <h2 id="confirm-title">Eliminar activo</h2>
            <p>
              ¿Seguro que quieres eliminar «{asset.name}» ({asset.tag})? Esta acción no se puede
              deshacer.
            </p>
          </div>
          <button
            type="button"
            className="modal__close"
            aria-label="Cerrar"
            onClick={onClose}
            disabled={busy}
          >
            ×
          </button>
        </div>
        <div className="modal__actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={busy}>
            {busy ? "Eliminando…" : "Eliminar"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user, logout, supabaseMode } = useAuth();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState("");
  const [plant, setPlant] = useState(PLANTS[0].id);
  const [selectedId, setSelectedId] = useState(null);
  const [tick, setTick] = useState(0);
  const [decision, setDecision] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const id = window.setInterval(() => setTick((t) => t + 1), 1400);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setBanner("");
    fetchAssets(user)
      .then((list) => {
        if (!active) return;
        setAssets(list);
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        setBanner(friendlyDataError(error));
        setAssets([]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const plantAssets = useMemo(
    () => assets.filter((a) => a.plant === plant),
    [assets, plant]
  );

  useEffect(() => {
    if (!plantAssets.some((a) => a.id === selectedId)) {
      setSelectedId(plantAssets[0]?.id ?? null);
    }
  }, [plantAssets, selectedId]);

  useEffect(() => {
    setDecision(null);
  }, [selectedId]);

  const asset = assets.find((a) => a.id === selectedId) || null;
  const plantName = PLANTS.find((p) => p.id === plant)?.name || PLANTS[0].name;
  const status = asset ? statusFromHealth(asset.health) : "ok";

  const temp = asset ? jitter(asset.sensors.temp, asset.signalSeed, tick, 0.6) : 0;
  const vib = asset ? jitter(asset.sensors.vibration, asset.signalSeed + 1, tick, 0.25) : 0;
  const aco = asset ? jitter(asset.sensors.acoustic, asset.signalSeed + 2, tick, 1.2) : 0;

  const wave = useMemo(
    () => waveform(asset ? asset.signalSeed : 1, tick),
    [asset, tick]
  );
  const clock = new Date().toLocaleTimeString("es-ES", { hour12: false });
  const anomaly = asset ? asset.anomaly : null;

  async function handleCreate(form) {
    const created = makeAsset(form);
    try {
      const saved = await insertAsset(user, created);
      setAssets((prev) => [...prev, saved]);
      setPlant(saved.plant);
      setSelectedId(saved.id);
      setDialog(null);
      return { ok: true };
    } catch (error) {
      return { error: friendlyDataError(error) };
    }
  }

  async function handleEdit(form) {
    if (!dialog?.asset) return { error: "No se encontró el activo." };
    const updated = editAsset(dialog.asset, form);
    try {
      const saved = await updateAsset(user, updated);
      setAssets((prev) => prev.map((a) => (a.id === saved.id ? saved : a)));
      setSelectedId(saved.id);
      if (saved.plant !== plant) setPlant(saved.plant);
      setDialog(null);
      return { ok: true };
    } catch (error) {
      return { error: friendlyDataError(error) };
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await removeAsset(user, pendingDelete.id);
      setAssets((prev) => prev.filter((a) => a.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (error) {
      setBanner(friendlyDataError(error));
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <Link to="/" className="brand__mark brand__mark--link" aria-label="Volver al inicio">
            <span />
            <span />
            <span />
          </Link>
          <div className="brand__text">
            <strong>OmniSense</strong>
            <span>mantenimiento predictivo · inspección multimodal</span>
          </div>
        </div>

        <div className="topbar__meta">
          {!supabaseMode && <span className="badge badge--demo">MODO LOCAL</span>}
          <label className="plant">
            <span>Planta</span>
            <select value={plant} onChange={(e) => setPlant(e.target.value)}>
              {PLANTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <span className="clock">
            <span className="live" aria-hidden="true" />
            {clock}
          </span>
          <div className="userbox">
            <span className="userbox__name" title={user?.email}>
              {user?.name}
            </span>
            <button type="button" className="btn btn--sm" onClick={handleLogout}>
              Salir
            </button>
          </div>
        </div>
      </header>

      {banner && (
        <div className="banner" role="alert">
          <span>{banner}</span>
          <button
            type="button"
            className="banner__close"
            aria-label="Cerrar aviso"
            onClick={() => setBanner("")}
          >
            ×
          </button>
        </div>
      )}

      <main className="console">
        <aside className="fleet" aria-label="Flota de activos">
          <div className="panel-head">
            <h2>Flota</h2>
            <span className="count">{plantAssets.length} activos</span>
          </div>

          <button
            type="button"
            className="btn btn--primary btn--block fleet__add"
            onClick={() => setDialog({ mode: "create" })}
          >
            + Nuevo activo
          </button>

          {loading ? (
            <p className="fleet__empty">Cargando activos…</p>
          ) : plantAssets.length > 0 ? (
            <ul className="fleet__list">
              {plantAssets.map((a) => {
                const s = statusFromHealth(a.health);
                const active = a.id === selectedId;
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      className={`asset-row ${active ? "is-active" : ""}`}
                      aria-pressed={active}
                      onClick={() => setSelectedId(a.id)}
                    >
                      <span className={`dot dot--${s}`} aria-hidden="true" />
                      <span className="asset-row__id">{a.tag}</span>
                      <span className="asset-row__name">{a.name}</span>
                      <span className="asset-row__health">
                        <span className="asset-row__num">{a.health}</span>
                        <span className="asset-row__status">{STATUS_LABEL[s]}</span>
                      </span>
                      <span className="asset-row__bar">
                        <span
                          className={`asset-row__fill dot--${s}`}
                          style={{ width: `${a.health}%` }}
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="fleet__empty">Esta planta no tiene activos todavía. Crea el primero.</p>
          )}

          <p className="fleet__note">
            {supabaseMode
              ? "Tus activos se guardan en tu cuenta de Supabase."
              : "Modo local de demostración con datos simulados."}
          </p>
        </aside>

        <section
          className="asset"
          aria-label={asset ? `Activo ${asset.tag}` : "Sin activo seleccionado"}
        >
          {asset ? (
            <>
              <div className="panel-head panel-head--asset">
                <div>
                  <h1>
                    {asset.name} <span className="tag">{asset.tag}</span>
                  </h1>
                  <p className="asset__line">
                    {plantName} · {asset.line}
                  </p>
                </div>
                <div className="asset__actions">
                  {asset.simulated && <span className="badge badge--ghost">Simulado</span>}
                  <span className={`pill pill--${status}`}>
                    <span className={`dot dot--${status}`} aria-hidden="true" />
                    {STATUS_LABEL[status]}
                  </span>
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() => setDialog({ mode: "edit", asset })}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn--sm btn--danger"
                    onClick={() => setPendingDelete(asset)}
                  >
                    Eliminar
                  </button>
                </div>
              </div>

              <div className="gauge-row">
                <div className="gauge-card">
                  <HealthGauge value={asset.health} status={status} />
                  <span className="gauge-card__label">Índice de salud</span>
                </div>
                <div className="tiles">
                  <SensorTile
                    label="Temperatura"
                    value={temp.toFixed(1)}
                    unit="°C"
                    limit={asset.limits.temp}
                    fraction={temp / asset.limits.temp}
                    seed={asset.signalSeed + 10}
                    tick={tick}
                    accent="var(--amber)"
                  />
                  <SensorTile
                    label="Vibración axial"
                    value={vib.toFixed(1)}
                    unit=" mm/s"
                    limit={asset.limits.vibration}
                    fraction={vib / asset.limits.vibration}
                    seed={asset.signalSeed + 20}
                    tick={tick}
                    accent="var(--cyan)"
                  />
                  <SensorTile
                    label="Ruido acústico"
                    value={Math.round(aco)}
                    unit=" dB(A)"
                    limit={asset.limits.acoustic}
                    fraction={aco / asset.limits.acoustic}
                    seed={asset.signalSeed + 30}
                    tick={tick}
                    accent="var(--cyan)"
                  />
                </div>
              </div>

              <div className="wave-block">
                <div className="wave-block__head">
                  <span>Vibración axial · serie temporal</span>
                  <span className="legend">
                    <span className="legend__swatch" />{" "}
                    {asset.simulated ? "señal simulada" : "señal en vivo"}
                  </span>
                </div>
                <Waveform
                  points={wave}
                  color={
                    status === "alarm"
                      ? "var(--alarm)"
                      : status === "warn"
                        ? "var(--amber)"
                        : "var(--cyan)"
                  }
                />
                <div className="wave-block__axis">
                  <span>0 s</span>
                  <span>ventana 6 s</span>
                </div>
              </div>

              <div className={`verdict verdict--${anomaly ? status : "ok"}`}>
                <div className="verdict__body">
                  <span className="verdict__kicker">
                    {anomaly ? "Anomalía verificada por el grafo" : "Sin anomalías verificadas"}
                  </span>
                  <strong className="verdict__title">
                    {anomaly ? anomaly.title : "Activo dentro de parámetros nominales"}
                  </strong>
                </div>
                {anomaly && (
                  <div className="verdict__conf">
                    <span>confianza</span>
                    <div className="conf-bar">
                      <span style={{ width: `${Math.round(anomaly.confidence * 100)}%` }} />
                    </div>
                    <span className="conf-num">{Math.round(anomaly.confidence * 100)}%</span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="asset__empty">
              <h1>Sin activo seleccionado</h1>
              <p>
                {loading
                  ? "Cargando tu flota…"
                  : "Crea un activo nuevo para empezar a inspeccionarlo en esta planta."}
              </p>
              {!loading && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => setDialog({ mode: "create" })}
                >
                  + Nuevo activo
                </button>
              )}
            </div>
          )}
        </section>

        <aside className="xai" aria-label="Explicación y bucle humano">
          <div className="panel-head">
            <h2>Explicación · XAI</h2>
            <span className="badge badge--ghost">HITL</span>
          </div>

          {asset && anomaly ? (
            <ol className="reasoning">
              {anomaly.reasoning.map((r, i) => (
                <li key={i}>
                  <span className="reasoning__src">{r.source}</span>
                  <span className="reasoning__text">{r.text}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="reasoning reasoning--empty">
              {asset
                ? "El grafo de conocimiento no ha detectado ninguna firma de fallo. Los sensores permanecen dentro de los límites del fabricante."
                : "Selecciona o crea un activo para ver su análisis explicable."}
            </p>
          )}

          {asset && (
            <figure className="cam">
              <HeatMap focus={asset.camFocus} status={status} />
              <figcaption>
                Grad-CAM · zona de atención{asset.simulated ? " (simulada)" : ""}
              </figcaption>
            </figure>
          )}

          <div className="hitl">
            <p className="hitl__q">
              {anomaly
                ? "¿Confirmas la lectura antes de generar la orden de intervención?"
                : "No hay intervención pendiente en este activo."}
            </p>
            <div className="hitl__actions">
              <button
                type="button"
                className="btn btn--primary"
                disabled={!anomaly || decision !== null}
                onClick={() => setDecision("validated")}
              >
                Confirmar intervención
              </button>
              <button
                type="button"
                className="btn"
                disabled={!anomaly || decision !== null}
                onClick={() => setDecision("dismissed")}
              >
                Marcar falso positivo
              </button>
            </div>
            <p
              className={`hitl__feedback ${decision ? "is-visible" : ""}`}
              role="status"
              aria-live="polite"
            >
              {decision === "validated" &&
                "Intervención registrada. El técnico mantiene el control final del bucle."}
              {decision === "dismissed" &&
                "Marcada como falso positivo. La corrección alimenta la rueda de datos."}
            </p>
          </div>
        </aside>
      </main>

      <footer className="kpis">
        <div className="kpis__label">Indicadores objetivo · proyección</div>
        <div className="kpis__grid">
          {KPIS.map((k) => (
            <div className="kpi" key={k.label}>
              <span className="kpi__value">{k.value}</span>
              <span className="kpi__label">{k.label}</span>
              <span className="kpi__note">{k.note}</span>
            </div>
          ))}
        </div>
        <p className="kpis__disclaimer">
          {supabaseMode
            ? "OmniSense · Los activos creados se guardan en tu cuenta de Supabase."
            : "OmniSense · Modo local de demostración con datos simulados."}
        </p>
      </footer>

      {dialog && (
        <AssetDialog
          mode={dialog.mode}
          initial={dialog.asset}
          onClose={() => setDialog(null)}
          onSave={dialog.mode === "edit" ? handleEdit : handleCreate}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          asset={pendingDelete}
          busy={deleting}
          onClose={() => setPendingDelete(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
