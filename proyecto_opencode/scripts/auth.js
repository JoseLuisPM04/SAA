/**
 * Módulo de autenticación simple para verificación de rol admin.
 * No usa innerHTML, solo lógica pura.
 * 
 * @module auth
 * 
 * **Nota de implementación:** Esta es una implementación de demostración client-side.
 * En producción, la autenticación y autorización deben realizarse en el servidor
 * con tokens JWT, sesiones seguras y validación de contraseñas hasheadas.
 */

const ADMIN_FLAG_KEY = 'isAdmin';
const ADMIN_PASSWORD = 'colegio2026';

/**
 * Verifica si el usuario tiene rol de administrador.
 * Comprueba el flag de autenticación en localStorage.
 * 
 * **Precondición:** Debe haberse llamado a `loginAdmin()` exitosamente en la sesión actual.
 * 
 * @function checkAdminRole
 * @returns {boolean} `true` si el usuario tiene rol admin verificado, `false` en caso contrario
 *   (incluye: flag no establecido, localStorage no disponible, modo navegación privada).
 * @throws {Error} No lanza errores; captura y maneja internamente errores de localStorage.
 * 
 * @example
 * if (checkAdminRole()) {
 *   // Permitir acceso a datos protegidos
 *   const contacts = await fetchContacts();
 * }
 */
export function checkAdminRole() {
  try {
    const flag = localStorage.getItem(ADMIN_FLAG_KEY);
    return flag === 'true';
  } catch (e) {
    // Si localStorage no está disponible (ej. modo privado), denegar acceso
    return false;
  }
}

/**
 * Intenta iniciar sesión como administrador.
 * 
 * **Precondición:** La contraseña debe coincidir con `ADMIN_PASSWORD` (definida en este módulo).
 * En producción, la verificación de credenciales debe hacerse en el servidor con hash seguro.
 * 
 * @function loginAdmin
 * @param {string} password - Contraseña proporcionada por el usuario
 * @returns {boolean} `true` si la contraseña es correcta y se estableció el flag de admin,
 *   `false` si la contraseña es incorrecta, no es string, o falló el guardado en localStorage.
 * @throws {Error} No lanza errores; captura y maneja internamente errores de localStorage.
 * 
 * @example
 * const success = loginAdmin('colegio2026');
 * if (success) {
 *   console.log('Sesión de admin iniciada');
 * }
 */
export function loginAdmin(password) {
  if (typeof password !== 'string') {
    return false;
  }
  if (password === ADMIN_PASSWORD) {
    try {
      localStorage.setItem(ADMIN_FLAG_KEY, 'true');
      return true;
    } catch (e) {
      return false;
    }
  }
  return false;
}

/**
 * Cierra la sesión de administrador.
 * Limpia el flag de autenticación de localStorage.
 * 
 * @function logoutAdmin
 * @returns {void} No retorna valor.
 * @throws {Error} No lanza errores; captura y maneja internamente errores de localStorage.
 * 
 * @example
 * logoutAdmin();
 * console.log('Sesión de admin cerrada');
 * // checkAdminRole() ahora retornará false
 */
export function logoutAdmin() {
  try {
    localStorage.removeItem(ADMIN_FLAG_KEY);
  } catch (e) {
    // Ignorar errores de localStorage
  }
}