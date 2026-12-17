// scripts/supabase-client.js
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const config = window.__SUPABASE_CONFIG__;
if (!config?.url || !config?.anonKey) {
  console.error('[Supabase] Configuración no encontrada. Define window.__SUPABASE_CONFIG__ = { url, anonKey } en index.html');
}

export const supabase = createClient(config?.url, config?.anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});