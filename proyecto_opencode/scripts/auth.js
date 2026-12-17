/**
 * Módulo de autenticación usando Supabase Auth.
 * Elimina dependencia de users.json y localStorage para auth.
 * 
 * @module auth
 */

import { supabase } from './supabase-client.js';

/**
 * Evento personalizado que se dispara cuando cambia el estado de autenticación.
 * @event authchange
 * @type {CustomEvent<{ authenticated: boolean, role: 'admin'|'user'|null, userId: string|null }>}
 */

// Cache de role en memoria
let _roleCache = null;

/**
 * Limpia el cache de role en memoria.
 * @function clearRoleCache
 * @returns {void}
 */
function clearRoleCache() {
  _roleCache = null;
}

/**
 * Obtiene el role del usuario desde la tabla public.users.
 * Usa cache en memoria para evitar consultas repetidas.
 * 
 * @async
 * @function fetchUserRole
 * @param {string} userId - ID del usuario (UUID de auth.users)
 * @returns {Promise<'admin'|'user'>} Role del usuario, 'user' por defecto si falla
 */
async function fetchUserRole(userId) {
  if (_roleCache) return _roleCache;

  try {
    const { data, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (error || !data) {
      console.warn('[Auth] No se pudo obtener role, usando default "user"', error);
      return 'user';
    }

    _roleCache = data.role;
    return _roleCache;
  } catch (e) {
    console.warn('[Auth] Error fetching role, usando default "user"', e);
    return 'user';
  }
}

/**
 * Dispara el evento personalizado authchange.
 * 
 * @function dispatchAuthChange
 * @param {boolean} authenticated - Si el usuario está autenticado
 * @param {'admin'|'user'|null} role - Role del usuario
 * @param {string|null} userId - ID del usuario
 * @returns {void}
 */
function dispatchAuthChange(authenticated, role, userId) {
  window.dispatchEvent(new CustomEvent('authchange', {
    detail: { authenticated, role, userId }
  }));
}

/**
 * Registra un nuevo usuario usando Supabase Auth.
 * El trigger en BD crea el perfil en public.users con role='user'.
 * 
 * @async
 * @function signUp
 * @param {string} email - Correo electrónico
 * @param {string} password - Contraseña
 * @returns {Promise<{ success: boolean, error?: string, user?: import('@supabase/supabase-js').User }>}
 *   - success: true si el registro fue exitoso
 *   - error: mensaje de error si falló
 *   - user: objeto usuario de Supabase si éxito
 */
export async function signUp(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string') {
    return { success: false, error: 'Email y contraseña son requeridos' };
  }

  if (password.length < 6) {
    return { success: false, error: 'La contraseña debe tener al menos 6 caracteres' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { success: false, error: 'Formato de email inválido' };
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    });

    if (error) {
      // Mapear errores comunes de Supabase
      let message = 'Error al registrar usuario';
      if (error.message.includes('already registered') || error.message.includes('already exists')) {
        message = 'Este email ya está registrado';
      } else if (error.message.includes('Password should be at least')) {
        message = 'La contraseña es muy corta (mínimo 6 caracteres)';
      } else if (error.message.includes('Invalid email')) {
        message = 'Formato de email inválido';
      } else {
        message = error.message;
      }
      return { success: false, error: message };
    }

    // El trigger en BD crea el perfil en public.users con role='user'
    // La sesión se inicia automáticamente si email confirmation está deshabilitado
    return { success: true, user: data.user };
  } catch (e) {
    console.error('[Auth] signUp error:', e);
    return { success: false, error: 'Error de red o servidor. Intenta de nuevo.' };
  }
}

/**
 * Inicia sesión con email y contraseña usando Supabase Auth.
 * 
 * @async
 * @function signIn
 * @param {string} email - Correo electrónico
 * @param {string} password - Contraseña
 * @returns {Promise<{ success: boolean, error?: string, user?: import('@supabase/supabase-js').User }>}
 *   - success: true si el login fue exitoso
 *   - error: mensaje de error si falló
 *   - user: objeto usuario de Supabase si éxito
 */
export async function signIn(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string') {
    return { success: false, error: 'Email y contraseña son requeridos' };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      let message = 'Credenciales inválidas';
      if (error.message.includes('Invalid login credentials') || error.message.includes('Email not confirmed')) {
        message = 'Email o contraseña incorrectos';
      } else if (error.message.includes('Email not confirmed')) {
        message = 'Confirma tu email antes de iniciar sesión';
      } else {
        message = error.message;
      }
      return { success: false, error: message };
    }

    return { success: true, user: data.user };
  } catch (e) {
    console.error('[Auth] signIn error:', e);
    return { success: false, error: 'Error de red o servidor. Intenta de nuevo.' };
  }
}

/**
 * Cierra la sesión actual usando Supabase Auth.
 * Limpia el cache local de role y dispara evento authchange.
 * 
 * @async
 * @function signOut
 * @returns {Promise<void>}
 */
export async function signOut() {
  try {
    await supabase.auth.signOut();
  } catch (e) {
    console.warn('[Auth] Error en signOut:', e);
  } finally {
    clearRoleCache();
    dispatchAuthChange(false, null, null);
  }
}

/**
 * Verifica el estado de autenticación actual.
 * Lee la sesión de Supabase y obtiene el role de public.users (con cache).
 * NO lanza errores; retorna estado no autenticado si falla.
 * 
 * @async
 * @function checkAuth
 * @returns {Promise<{ authenticated: boolean, role: 'admin'|'user'|null, userId: string|null }>}
 */
export async function checkAuth() {
  try {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session?.user) {
      return { authenticated: false, role: null, userId: null };
    }

    const role = await fetchUserRole(session.user.id);
    return {
      authenticated: true,
      role,
      userId: session.user.id
    };
  } catch (e) {
    console.warn('[Auth] checkAuth error:', e);
    return { authenticated: false, role: null, userId: null };
  }
}

/**
 * Obtiene el usuario actual de Supabase Auth (helper).
 * 
 * @async
 * @function getCurrentUser
 * @returns {Promise<import('@supabase/supabase-js').User|null>} Usuario actual o null
 */
export async function getCurrentUser() {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  } catch (e) {
    console.warn('[Auth] getCurrentUser error:', e);
    return null;
  }
}

// Listener de cambios de estado de autenticación de Supabase
supabase.auth.onAuthStateChange(async (event, session) => {
  // event: 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'USER_UPDATED' | 'PASSWORD_RECOVERY'
  if (event === 'SIGNED_IN' && session) {
    // Fetch role y cache
    const role = await fetchUserRole(session.user.id);
    _roleCache = role;
    dispatchAuthChange(true, role, session.user.id);
  } else if (event === 'SIGNED_OUT') {
    _roleCache = null;
    dispatchAuthChange(false, null, null);
  } else if (event === 'TOKEN_REFRESHED' && session) {
    // Sesión renovada, role ya en cache
    dispatchAuthChange(true, _roleCache, session.user.id);
  } else if (event === 'USER_UPDATED' && session) {
    // Usuario actualizado (ej. email change), refrescar role por si acaso
    const role = await fetchUserRole(session.user.id);
    _roleCache = role;
    dispatchAuthChange(true, role, session.user.id);
  }
  // PASSWORD_RECOVERY no requiere acción especial aquí
});

// Exportar también login/logout como alias para compatibilidad temporal si se usa en otro lado
export const login = signIn;
export const logout = signOut;