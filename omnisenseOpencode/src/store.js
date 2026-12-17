// Almacén de activos.
// - Con Supabase configurado, los activos se guardan en la tabla `assets`
//   (una fila por activo, con el objeto completo en la columna `data`).
// - Sin Supabase, se usa localStorage como modo local de demostración.
import { ASSETS, statusFromHealth } from "./data.js";
import { supabase } from "./supabase.js";

const ASSETS_KEY = "omnisense.assets.v1";
const PLANT_IDS = ["norte", "sur"];

const PROFILES = {
  ok: { health: 93, temp: 48.2, vibration: 2.1, acoustic: 52, confidence: null },
  warn: { health: 68, temp: 78.4, vibration: 5.2, acoustic: 66, confidence: 0.74 },
  alarm: { health: 43, temp: 101.3, vibration: 7.9, acoustic: 78, confidence: 0.93 },
};

const LIMITS = { temp: 85, vibration: 4.5, acoustic: 70 };

function normalize(list) {
  return list.map((asset, index) => ({
    ...asset,
    plant: asset.plant || PLANT_IDS[index % PLANT_IDS.length],
    simulated: asset.simulated ?? true,
  }));
}

// --- Persistencia local ------------------------------------------------------

function loadLocalAssets() {
  try {
    const raw = window.localStorage.getItem(ASSETS_KEY);
    if (!raw) return normalize(ASSETS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return normalize(ASSETS);
    return normalize(parsed);
  } catch {
    return normalize(ASSETS);
  }
}

function saveLocalAssets(list) {
  try {
    window.localStorage.setItem(ASSETS_KEY, JSON.stringify(list));
  } catch {
    /* almacenamiento no disponible */
  }
}

// --- Perfiles / construcción de activos -------------------------------------

function anomalyFor(name, tag, level, profile) {
  if (level === "ok") return null;
  return {
    title:
      level === "alarm"
        ? `Desviación severa en ${tag}`
        : `Deriva temprana en ${tag}`,
    confidence: profile.confidence,
    verified: true,
    reasoning: [
      {
        source: "Sensor · multimodal",
        text: `Temperatura ${profile.temp.toFixed(1)} °C, vibración ${profile.vibration.toFixed(
          1
        )} mm/s y ruido ${profile.acoustic} dB(A) fuera del patrón nominal del activo.`,
      },
      {
        source: "Línea base del activo",
        text: `El activo "${name}" supera la envolvente aprendida durante los últimos 30 días.`,
      },
      {
        source: "Grafo de conocimiento",
        text: "La combinación multimodal es compatible con degradación progresiva; se recomienda inspección.",
      },
    ],
  };
}

function applyLevel(asset, level) {
  const key = PROFILES[level] ? level : "ok";
  const profile = PROFILES[key];
  const tag = asset.tag.trim().toUpperCase();
  const name = asset.name.trim();
  return {
    ...asset,
    tag,
    status: statusFromHealth(profile.health),
    health: profile.health,
    sensors: {
      temp: profile.temp,
      vibration: profile.vibration,
      acoustic: profile.acoustic,
    },
    limits: { ...LIMITS },
    anomaly: anomalyFor(name, tag, key, profile),
  };
}

function newId(tag) {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ? uuid : `${tag}-${Date.now()}`;
}

// Crea un activo nuevo. Los activos creados por el usuario no son simulados.
export function makeAsset({ name, tag, line, plant, level }) {
  const cleanTag = tag.trim().toUpperCase();
  const seed = Math.floor(Math.random() * 90) + 2;
  const base = {
    id: newId(cleanTag),
    name: name.trim(),
    tag: cleanTag,
    line: line.trim() || "Sin línea asignada",
    plant: PLANT_IDS.includes(plant) ? plant : PLANT_IDS[0],
    status: "ok",
    health: 93,
    sensors: { temp: 48.2, vibration: 2.1, acoustic: 52 },
    limits: { ...LIMITS },
    anomaly: null,
    camFocus: { x: 0.5, y: 0.52, r: 0.24 },
    signalSeed: seed,
    simulated: false,
    created: true,
  };
  return applyLevel(base, level);
}

// Aplica los cambios de un formulario de edición conservando id y semilla.
export function editAsset(asset, form) {
  const updated = {
    ...asset,
    name: form.name.trim(),
    tag: form.tag.trim().toUpperCase(),
    line: form.line.trim() || "Sin línea asignada",
    plant: PLANT_IDS.includes(form.plant) ? form.plant : asset.plant,
  };
  return applyLevel(updated, form.level);
}

// --- API asíncrona (Supabase o local) ---------------------------------------

export async function fetchAssets(user) {
  if (!supabase || !user) return loadLocalAssets();

  const { data, error } = await supabase
    .from("assets")
    .select("id, data")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data || []).map((row) => ({ ...row.data, id: row.id }));
}

// Activo público para la vista previa de la landing (data.preview = true).
// Se puede leer sin sesión gracias a la política RLS incluida en docs/supabase.sql.
export async function fetchPreviewAsset() {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("assets")
    .select("id, data")
    .contains("data", { preview: true })
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  return { ...data.data, id: data.id };
}

export async function insertAsset(user, asset) {
  if (!supabase || !user) {
    const next = [...loadLocalAssets(), asset];
    saveLocalAssets(next);
    return asset;
  }

  const { error } = await supabase
    .from("assets")
    .insert({ id: asset.id, user_id: user.id, data: asset });
  if (error) throw error;
  return asset;
}

export async function updateAsset(user, asset) {
  if (!supabase || !user) {
    const next = loadLocalAssets().map((a) => (a.id === asset.id ? asset : a));
    saveLocalAssets(next);
    return asset;
  }

  const { error } = await supabase
    .from("assets")
    .update({ data: asset })
    .eq("id", asset.id)
    .eq("user_id", user.id);
  if (error) throw error;
  return asset;
}

export async function removeAsset(user, id) {
  if (!supabase || !user) {
    saveLocalAssets(loadLocalAssets().filter((a) => a.id !== id));
    return;
  }

  const { error } = await supabase
    .from("assets")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) throw error;
}

// Expuesto para poder restaurar la vista si Supabase falla.
export { loadLocalAssets };

// Traduce errores frecuentes de Supabase a algo accionable.
export function friendlyDataError(error) {
  const message = error?.message || "No se pudo completar la operación.";
  const lower = message.toLowerCase();
  if (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    lower.includes("does not exist") ||
    lower.includes("could not find the table") ||
    lower.includes("schema cache")
  ) {
    return "Falta la tabla 'assets' en Supabase. Ejecuta el SQL de docs/supabase.sql.";
  }
  if (error?.code === "42501" || lower.includes("row-level security")) {
    return "Supabase ha bloqueado la operación por RLS. Revisa las políticas de docs/supabase.sql.";
  }
  if (lower.includes("jwt") || lower.includes("invalid api key")) {
    return "La sesión o la clave de Supabase no es válida. Vuelve a iniciar sesión.";
  }
  return message;
}

// Formulario público de contacto: inserción anónima en `contact_messages`.
// La lectura queda reservada al panel de Supabase (no concedemos select a anon).
export async function sendContactMessage(values) {
  if (!supabase) {
    throw new Error(
      "Supabase no está configurado en este entorno. Escríbenos a hola@omnisense.io."
    );
  }

  const { error } = await supabase.from("contact_messages").insert({
    name: values.name.trim(),
    email: values.email.trim().toLowerCase(),
    company: values.company.trim() || null,
    subject: values.subject || "otro",
    message: values.message.trim(),
  });

  if (error) throw error;
}

export function friendlyContactError(error) {
  const message = error?.message || "No se pudo enviar el mensaje.";
  const lower = message.toLowerCase();
  if (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    lower.includes("does not exist") ||
    lower.includes("could not find the table") ||
    lower.includes("schema cache")
  ) {
    return "El formulario aún no está conectado: falta la tabla 'contact_messages'. Ejecuta docs/supabase.sql y vuelve a intentarlo.";
  }
  if (error?.code === "42501" || lower.includes("row-level security")) {
    return "Supabase ha bloqueado el envío por RLS. Revisa la política de inserción de docs/supabase.sql.";
  }
  return message;
}

// =====================================================================
// OMNISENSE · Gestión de formularios de contacto (tabla contacts)
// Dashboard de administración para ver y gestionar mensajes
// =====================================================================

// Mapea errores de Supabase a códigos de estado HTTP amigables.
function mapSupabaseError(error) {
  const mapped = new Error(error.message || 'Error en la base de datos');

  if (error.code === 'PGRST116' || error.message?.includes('no rows')) {
    mapped.status = 404;
  } else if (error.code === '42501' || error.message?.includes('policy') || error.message?.includes('RLS') || error.message?.includes('permission denied')) {
    mapped.status = 403;
  } else if (error.code === '23505') {
    mapped.status = 409; // conflict
  } else if (error.code?.startsWith('23') || error.code?.startsWith('22')) {
    mapped.status = 400; // data error
  } else if (error.message?.includes('JWT') || error.message?.includes('auth')) {
    mapped.status = 401;
  } else {
    mapped.status = 500;
  }

  // Error de red (fetch failed)
  if (error.name === 'TypeError' && error.message.includes('fetch')) {
    mapped.status = 0;
  }

  return mapped;
}

// Valida formato de correo electrónico básico.
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Obtiene la lista de contactos desde Supabase.
 * Requiere rol de administrador (verificado por RLS en BD).
 * 
 * @returns {Promise<Array<Object>>} Array de contactos ordenados por fecha descendente.
 * @throws {Error} Error con propiedad `status` indicando el código HTTP.
 */
export async function fetchContacts() {
  if (!supabase) {
    const error = new Error('Supabase no está configurado');
    error.status = 500;
    throw error;
  }

  try {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .order('date', { ascending: false });

    if (error) {
      const mappedError = mapSupabaseError(error);
      throw mappedError;
    }

    return data || [];
  } catch (error) {
    if (error.status) throw error;
    const networkError = new Error('Error de conexión');
    networkError.status = 0;
    throw networkError;
  }
}

/**
 * Actualiza el estado de un contacto en Supabase.
 * Requiere rol de administrador (verificado por RLS en BD).
 * 
 * @param {string} contactId - ID del contacto (UUID)
 * @param {string} newStatus - Nuevo estado ('nuevo', 'leido', 'archivado')
 * @returns {Promise<Object>} Contacto actualizado.
 * @throws {Error} Error con status 403 si no es admin, 404 si no se encuentra, 400 si estado inválido.
 */
export async function updateContactStatus(contactId, newStatus) {
  if (!supabase) {
    const error = new Error('Supabase no está configurado');
    error.status = 500;
    throw error;
  }

  const validStatuses = ['nuevo', 'leido', 'archivado'];
  if (!validStatuses.includes(newStatus)) {
    const error = new Error('Estado inválido');
    error.status = 400;
    throw error;
  }

  try {
    const { data, error } = await supabase
      .from('contacts')
      .update({ status: newStatus })
      .eq('id', contactId)
      .select()
      .single();

    if (error) {
      const mappedError = mapSupabaseError(error);
      throw mappedError;
    }

    return data;
  } catch (error) {
    if (error.status) throw error;
    const networkError = new Error('Error de conexión');
    networkError.status = 0;
    throw networkError;
  }
}

/**
 * Crea un nuevo contacto (formulario público).
 * No requiere autenticación (RLS permite insert anónimo).
 * 
 * @param {Object} contactData - Datos del contacto
 * @param {string} contactData.name - Nombre del remitente
 * @param {string} contactData.email - Correo electrónico
 * @param {string} contactData.company - Empresa (opcional)
 * @param {string} contactData.subject - Asunto
 * @param {string} contactData.message - Mensaje
 * @returns {Promise<Object>} Contacto creado con ID y fecha.
 * @throws {Error} Error con status 400 si faltan campos obligatorios o formato inválido.
 */
export async function createContact(contactData) {
  if (!supabase) {
    const error = new Error('Supabase no está configurado');
    error.status = 500;
    throw error;
  }

  // Validar campos obligatorios
  if (!contactData || typeof contactData !== 'object') {
    const error = new Error('Datos de contacto requeridos');
    error.status = 400;
    throw error;
  }

  const { name, email, company, subject, message } = contactData;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    const error = new Error('El nombre es obligatorio');
    error.status = 400;
    throw error;
  }

  if (!email || typeof email !== 'string' || !isValidEmail(email)) {
    const error = new Error('Correo electrónico inválido');
    error.status = 400;
    throw error;
  }

  if (!subject || typeof subject !== 'string' || subject.trim().length === 0) {
    const error = new Error('El asunto es obligatorio');
    error.status = 400;
    throw error;
  }

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    const error = new Error('El mensaje es obligatorio');
    error.status = 400;
    throw error;
  }

  // Validar longitudes máximas
  if (name.length > 100) {
    const error = new Error('El nombre no puede exceder 100 caracteres');
    error.status = 400;
    throw error;
  }

  if (email.length > 254) {
    const error = new Error('El correo electrónico no puede exceder 254 caracteres');
    error.status = 400;
    throw error;
  }

  if (subject.length > 200) {
    const error = new Error('El asunto no puede exceder 200 caracteres');
    error.status = 400;
    throw error;
  }

  if (message.length > 5000) {
    const error = new Error('El mensaje no puede exceder 5000 caracteres');
    error.status = 400;
    throw error;
  }

  try {
    const newContact = {
      name: name.trim(),
      email: email.trim(),
      company: company?.trim() || null,
      subject: subject.trim(),
      message: message.trim(),
      date: new Date().toISOString(),
      status: 'nuevo'
      // id se genera automático en BD (uuid)
    };

    const { data, error } = await supabase
      .from('contacts')
      .insert(newContact)
      .select()
      .single();

    if (error) {
      const mappedError = mapSupabaseError(error);
      throw mappedError;
    }

    return data;
  } catch (error) {
    if (error.status) throw error;
    const saveError = new Error('Error al guardar el contacto');
    saveError.status = 500;
    throw saveError;
  }
}

/**
 * Traduce errores de la API de contactos (admin) a mensajes amigables.
 */
export function friendlyContactAdminError(error) {
  const message = error?.message || 'No se pudo completar la operación.';
  const lower = message.toLowerCase();
  const status = error?.status;

  if (status === 403) {
    return 'No tienes permisos para realizar esta acción. Se requiere rol de administrador.';
  }
  if (status === 404) {
    return 'No se encontró el contacto solicitado.';
  }
  if (status === 400) {
    return message;
  }
  if (status === 409) {
    return 'Ya existe un registro con esos datos.';
  }
  if (status === 0) {
    return 'Error de conexión. Verifica tu conexión a internet e inténtalo de nuevo.';
  }
  if (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    lower.includes('does not exist') ||
    lower.includes('could not find the table') ||
    lower.includes('schema cache')
  ) {
    return 'La tabla de contactos no existe en Supabase. Ejecuta el SQL de docs/supabase.sql.';
  }
  if (error?.code === '42501' || lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Supabase ha bloqueado la operación por RLS. Revisa las políticas de docs/supabase.sql.';
  }
  if (lower.includes('jwt') || lower.includes('invalid api key')) {
    return 'La sesión o la clave de Supabase no es válida. Vuelve a iniciar sesión.';
  }
  return message;
}
