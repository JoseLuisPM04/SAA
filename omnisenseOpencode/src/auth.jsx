// Autenticación.
// - Si hay Supabase configurado (VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY),
//   el login/registro se hace contra Supabase Auth.
// - Si no, se usa un modo local de demostración con localStorage.
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { supabase, supabaseConfigured } from "./supabase.js";

const USERS_KEY = "omnisense.users.v1";
const SESSION_KEY = "omnisense.session.v1";

const AuthContext = createContext(null);

// --- Modo local (solo si Supabase no está configurado) -----------------------

function hash(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 33) ^ text.charCodeAt(i);
  }
  return (h >>> 0).toString(16);
}

function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* almacenamiento no disponible */
  }
}

function seedUsers() {
  const users = readJSON(USERS_KEY, null);
  if (Array.isArray(users) && users.length) return users;
  const demo = [
    {
      id: "u-demo",
      name: "Operador Demo",
      email: "demo@omnisense.io",
      password: hash("demo1234"),
    },
  ];
  writeJSON(USERS_KEY, demo);
  return demo;
}

// --- Helpers de Supabase -----------------------------------------------------

// Cache de roles en memoria para evitar consultas repetidas
const roleCache = new Map();

async function fetchUserRole(userId) {
  if (!supabase) return 'user';
  if (roleCache.has(userId)) return roleCache.get(userId);

  try {
    const { data, error } = await supabase
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    if (error || !data) {
      console.warn('[Auth] No se pudo obtener role, usando default "user"', error);
      roleCache.set(userId, 'user');
      return 'user';
    }

    roleCache.set(userId, data.role);
    return data.role;
  } catch (e) {
    console.warn('[Auth] Error fetching role, usando default "user"', e);
    roleCache.set(userId, 'user');
    return 'user';
  }
}

function clearRoleCache(userId) {
  if (userId) roleCache.delete(userId);
  else roleCache.clear();
}

function mapUser(authUser) {
  if (!authUser) return null;
  return {
    id: authUser.id,
    name:
      authUser.user_metadata?.name ||
      authUser.email?.split("@")[0] ||
      "Operador",
    email: authUser.email,
    // role se cargará async y se añadirá al objeto user
  };
}

function friendlyAuthError(error) {
  const message = error?.message || "No se pudo completar la operación.";
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Correo o contraseña incorrectos.";
  }
  if (lower.includes("email not confirmed")) {
    return "Debes confirmar tu correo antes de entrar. Revisa tu bandeja.";
  }
  if (lower.includes("already registered") || lower.includes("already been registered")) {
    return "Ya existe una cuenta con ese correo.";
  }
  if (lower.includes("password should be at least")) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  if (lower.includes("unable to validate email")) {
    return "El correo no tiene un formato válido.";
  }
  return message;
}

// --- Provider ----------------------------------------------------------------

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() =>
    supabaseConfigured ? null : readJSON(SESSION_KEY, null)
  );
  const [loading, setLoading] = useState(supabaseConfigured);

  // Cargar role del usuario cuando hay sesión
  async function loadUserWithRole(sessionUser) {
    const baseUser = mapUser(sessionUser);
    if (!baseUser || !supabase) return baseUser;

    const role = await fetchUserRole(baseUser.id);
    return { ...baseUser, role };
  }

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const userWithRole = await loadUserWithRole(data.session?.user);
      setUser(userWithRole);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const userWithRole = await loadUserWithRole(session?.user);
      setUser(userWithRole);
      setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => {
    async function login(email, password) {
      const clean = email.trim().toLowerCase();

      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: clean,
          password,
        });
        if (error) return { ok: false, error: friendlyAuthError(error) };
        const userWithRole = await loadUserWithRole(data.user);
        setUser(userWithRole);
        return { ok: true };
      }

      const users = seedUsers();
      const found = users.find((u) => u.email === clean);
      if (!found) return { ok: false, error: "No existe ninguna cuenta con ese correo." };
      if (found.password !== hash(password)) {
        return { ok: false, error: "Contraseña incorrecta. Inténtalo de nuevo." };
      }
      const session = { id: found.id, name: found.name, email: found.email, role: 'user' };
      writeJSON(SESSION_KEY, session);
      setUser(session);
      return { ok: true };
    }

    async function register({ name, email, password }) {
      const clean = email.trim().toLowerCase();
      const displayName = name.trim();

      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: clean,
          password,
          options: { data: { name: displayName } },
        });
        if (error) return { ok: false, error: friendlyAuthError(error) };
        // Si el proyecto exige confirmar el correo, no hay sesión todavía.
        if (!data.session) return { ok: true, needsConfirm: true };
        const userWithRole = await loadUserWithRole(data.user);
        setUser(userWithRole);
        return { ok: true };
      }

      const users = seedUsers();
      if (users.some((u) => u.email === clean)) {
        return { ok: false, error: "Ya existe una cuenta con ese correo." };
      }
      const account = {
        id: `u-${Date.now()}`,
        name: displayName,
        email: clean,
        password: hash(password),
      };
      writeJSON(USERS_KEY, [...users, account]);
      const session = { id: account.id, name: account.name, email: account.email, role: 'user' };
      writeJSON(SESSION_KEY, session);
      setUser(session);
      return { ok: true };
    }

    async function logout() {
      if (supabase) {
        const currentUser = user;
        await supabase.auth.signOut();
        if (currentUser) clearRoleCache(currentUser.id);
        setUser(null);
        return;
      }
      try {
        window.localStorage.removeItem(SESSION_KEY);
      } catch {
        /* noop */
      }
      setUser(null);
    }

    return {
      user,
      loading,
      login,
      register,
      logout,
      supabaseMode: supabaseConfigured,
      isAdmin: user?.role === 'admin',
    };
  }, [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
