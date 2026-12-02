import { createClient } from "@supabase/supabase-js";

// Acepta el nombre estándar de la variable y una variante con errata habitual.
const url =
  import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABAS_URL || "";
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  "";

// Solo se considera configurado si ambas variables tienen valor.
// Nunca imprimimos ni exponemos los valores de las claves.
export const supabaseConfigured = Boolean(url && publishableKey);

export const supabase = supabaseConfigured
  ? createClient(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
