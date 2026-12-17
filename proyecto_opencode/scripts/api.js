/**
 * Módulo de API para acceso a datos de contactos.
 * Requiere verificación de rol admin antes de permitir la lectura.
 * 
 * @module api
 */

/**
 * Verifica el rol de administrador antes de permitir acceso a datos.
 * @function checkAdminRole
 * @memberof module:auth
 * @returns {boolean} true si el usuario tiene rol admin, false en caso contrario
 */

import { checkAdminRole } from './auth.js';

const CONTACTS_URL = '/data/contacts.json';

/**
 * Obtiene la lista de contactos desde el almacenamiento.
 * 
 * **Precondición:** El usuario debe tener rol `admin` verificado (ver `checkAdminRole()`).
 * En entorno de producción, esta verificación debería realizarse en el servidor.
 * 
 * @function fetchContacts
 * @returns {Promise<Array<Object>>} Promesa que resuelve a un array de objetos de contacto.
 *   Cada contacto tiene la estructura:
 *   - `id` {string} - Identificador único
 *   - `name` {string} - Nombre del remitente
 *   - `email` {string} - Correo electrónico
 *   - `message` {string} - Mensaje enviado
 *   - `date` {string} - Fecha ISO 8601 del envío
 * @throws {Error} Error con propiedad `status` indicando el código HTTP simulado:
 *   - `403` - No autorizado (rol admin no verificado)
 *   - `404` - No encontrado (archivo de contactos no existe, retorna array vacío)
 *   - `500` - Error interno (formato de datos inválido o error de servidor)
 *   - `0` - Error de red/conección
 * 
 * @example
 * try {
 *   const contacts = await fetchContacts();
 *   console.log(contacts); // [{ id: '1', name: 'Juan', email: 'juan@ejemplo.com', message: 'Hola', date: '2026-01-15T10:30:00.000Z' }]
 * } catch (error) {
 *   if (error.status === 403) console.log('Acceso denegado: se requiere rol admin');
 * }
 */
export async function fetchContacts() {
  // Verificar rol admin antes de hacer la petición
  if (!checkAdminRole()) {
    const error = new Error('No autorizado');
    error.status = 403;
    throw error;
  }

  try {
    const response = await fetch(CONTACTS_URL);

    // Manejar 404 - archivo no encontrado, devolver array vacío
    if (response.status === 404) {
      return [];
    }

    // Manejar otros errores HTTP (500, etc.)
    if (!response.ok) {
      const error = new Error('Error al cargar los contactos');
      error.status = response.status;
      throw error;
    }

    const data = await response.json();

    // Validar que la respuesta sea un array
    if (!Array.isArray(data)) {
      const error = new Error('Formato de datos inválido');
      error.status = 500;
      throw error;
    }

    return data;
  } catch (error) {
    // Si ya es un error nuestro con status, relanzarlo
    if (error.status) {
      throw error;
    }
    // Error de red u otro error inesperado
    const networkError = new Error('Error de conexión');
    networkError.status = 0;
    throw networkError;
  }
}