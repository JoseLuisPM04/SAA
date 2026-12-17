/**
 * Módulo de API para acceso a datos de contactos usando Supabase.
 * Requiere verificación de rol admin antes de permitir la lectura/actualización.
 * 
 * @module api
 */

import { supabase } from './supabase-client.js';
import { checkAuth } from './auth.js';

/**
 * Verifica que el usuario actual tenga rol de administrador.
 * @throws {Error} Error con status 403 si no es admin.
 */
function requireAdmin() {
  const auth = checkAuth();
  if (auth.role !== 'admin') {
    const error = new Error('No autorizado: se requiere rol de administrador');
    error.status = 403;
    throw error;
  }
}

/**
 * Mapea errores de Supabase a errores con status HTTP.
 * @param {Object} error - Error de Supabase
 * @returns {Error} Error mapeado con propiedad status
 */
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

/**
 * Valida formato de correo electrónico básico.
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Obtiene la lista de contactos desde Supabase.
 * Requiere rol de administrador.
 * 
 * @function fetchContacts
 * @returns {Promise<Array<Object>>} Promesa que resuelve a un array de objetos de contacto.
 *   Cada contacto tiene la estructura:
 *   - `id` {string} - Identificador único (UUID)
 *   - `name` {string} - Nombre del remitente
 *   - `email` {string} - Correo electrónico
 *   - `subject` {string} - Asunto del mensaje
 *   - `message` {string} - Mensaje enviado
 *   - `date` {string} - Fecha ISO 8601 del envío
 *   - `status` {string} - Estado: 'nuevo', 'leido', 'archivado'
 * @throws {Error} Error con propiedad `status` indicando el código HTTP:
 *   - `403` - No autorizado (rol admin no verificado)
 *   - `401` - No autenticado
 *   - `500` - Error interno del servidor
 *   - `0` - Error de red/conexión
 * 
 * @example
 * try {
 *   const contacts = await fetchContacts();
 *   console.log(contacts);
 * } catch (error) {
 *   if (error.status === 403) console.log('Acceso denegado: se requiere rol admin');
 * }
 */
export async function fetchContacts() {
  // Verificar rol admin antes de hacer la petición (defensa client-side)
  requireAdmin();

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
 * Requiere rol de administrador.
 * 
 * @function updateContactStatus
 * @param {string} contactId - ID del contacto a actualizar (UUID)
 * @param {string} newStatus - Nuevo estado ('nuevo', 'leido', 'archivado')
 * @returns {Promise<Object>} Promesa que resuelve al contacto actualizado.
 * @throws {Error} Error con status 403 si no es admin, 404 si no se encuentra, 400 si estado inválido.
 * 
 * @example
 * try {
 *   const updated = await updateContactStatus('uuid-aqui', 'leido');
 *   console.log(updated); // { id: 'uuid-aqui', ..., status: 'leido' }
 * } catch (error) {
 *   if (error.status === 403) console.log('Acceso denegado');
 * }
 */
export async function updateContactStatus(contactId, newStatus) {
  requireAdmin();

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
 * @function createContact
 * @param {Object} contactData - Datos del contacto
 * @param {string} contactData.name - Nombre del remitente
 * @param {string} contactData.email - Correo electrónico
 * @param {string} contactData.subject - Asunto
 * @param {string} contactData.message - Mensaje
 * @returns {Promise<Object>} Promesa que resuelve al contacto creado con ID y fecha.
 * @throws {Error} Error con status 400 si faltan campos obligatorios o formato inválido.
 * 
 * @example
 * try {
 *   const newContact = await createContact({
 *     name: 'Juan Pérez',
 *     email: 'juan@ejemplo.com',
 *     subject: 'Consulta',
 *     message: 'Hola, tengo una pregunta...'
 *   });
 *   console.log(newContact); // { id: 'uuid', name: 'Juan Pérez', ..., date: '2026-...', status: 'nuevo' }
 * } catch (error) {
 *   if (error.status === 400) console.log('Datos inválidos');
 * }
 */
export async function createContact(contactData) {
  // Validar campos obligatorios
  if (!contactData || typeof contactData !== 'object') {
    const error = new Error('Datos de contacto requeridos');
    error.status = 400;
    throw error;
  }

  const { name, email, subject, message } = contactData;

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