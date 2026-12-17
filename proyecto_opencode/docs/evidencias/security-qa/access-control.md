# Auditoría de Control de Acceso - Admin Contact Dashboard

**Fecha:** 2026-12-17  
**Auditor:** Security QA  
**Alcance:** `scripts/auth.js`, `scripts/api.js`, `scripts/admin-dashboard.js`, `index.html#admin-dashboard`

---

## Resumen Ejecutivo

El control de acceso se implementa **client-side** mediante:
- Flag `isAdmin` en `localStorage` (establecido tras login exitoso)
- Verificación en `checkAdminRole()` antes de cada operación sensible
- `fetchContacts()` lanza error 403 si `checkAdminRole()` retorna `false`
- UI muestra login si no hay flag, dashboard si lo hay

**Limitación crítica:** Al ser sitio estático, **`data/contacts.json` es públicamente accesible** vía HTTP directo. La protección client-side solo afecta a la UI y a `fetchContacts()`; no protege el archivo JSON en sí.

---

## Casos de Prueba y Resultados

### 1. Admin válido: login "admin"/"colegio2026"
- **Acción:** Navegar a `#admin-dashboard`, introducir contraseña `colegio2026`, submit
- **Resultado esperado:** `loginAdmin()` retorna `true`, `localStorage.setItem('isAdmin', 'true')`, `checkAdminRole()` → `true`, `fetchContacts()` resuelve con array de contactos, UI muestra listado + modal detalle
- **Evidencia código:**
  - `auth.js:64-67` — comparación `password === ADMIN_PASSWORD` y `localStorage.setItem`
  - `auth.js:32-40` — `checkAdminRole()` lee flag y retorna `true`
  - `api.js:47-53` — `fetchContacts()` verifica `checkAdminRole()` antes de fetch
  - `admin-dashboard.js:411-418` — `handleLogin()` llama `loginAdmin()`, si éxito → `showDashboardView()` + `loadContacts()`
- **Estado:** **PASS** (lógica correcta)

### 2. No autenticado (sin login previo)
- **Acción:** Navegar a `#admin-dashboard` sin haber hecho login
- **Resultado esperado:** `checkAdminRole()` → `false` (flag no existe), `initAdminDashboard()` → `showLoginView()`, UI muestra formulario login, **no** se llama `fetchContacts()`
- **Evidencia código:**
  - `admin-dashboard.js:562-570` — `initAdminDashboard()` verifica `checkAdminRole()`, si `false` → `showLoginView()`
  - `admin-dashboard.js:375-379` — `showLoginView()` muestra login, oculta contenido
- **Estado:** **PASS**

### 3. Contraseña incorrecta
- **Acción:** En formulario login, introducir contraseña errónea (ej. `wrong`), submit
- **Resultado esperado:** `loginAdmin()` retorna `false`, no se setea flag, `handleLogin()` muestra error "Contraseña incorrecta", UI permanece en login
- **Evidencia código:**
  - `auth.js:60-73` — `loginAdmin()` retorna `false` si `password !== ADMIN_PASSWORD`
  - `admin-dashboard.js:415-422` — `handleLogin()` maneja `success === false` → `showLoginError()`
- **Estado:** **PASS**

### 4. localStorage manipulado (flag `isAdmin=true` sin password)
- **Acción:** En DevTools Console: `localStorage.setItem('isAdmin', 'true')`, luego recargar `#admin-dashboard`
- **Resultado esperado:** `checkAdminRole()` → `true` (flag existe), `initAdminDashboard()` → `showDashboardView()` + `loadContacts()`, `fetchContacts()` se ejecuta y **resuelve** (porque la verificación pasa client-side)
- **Hallazgo:** **El bypass client-side FUNCIONA** — si el atacante setea el flag manualmente, accede a los datos vía `fetchContacts()`
- **Evidencia código:**
  - `auth.js:34-35` — `checkAdminRole()` solo verifica `flag === 'true'`, no valida origen
  - `api.js:49-53` — `fetchContacts()` confía en `checkAdminRole()`
- **Gravedad:** **ALTA** (arquitectura client-side)
- **Mitigación:** En producción, verificación de rol **debe ser server-side** (JWT, sesión, middleware). El JSON no debe servirse estáticamente.

### 5. Acceso directo a `data/contacts.json` vía navegador
- **Acción:** `GET http://127.0.0.1:8080/data/contacts.json`
- **Resultado:** **200 OK** — archivo JSON completo servido sin autenticación
- **Prueba real:** `Invoke-WebRequest -Uri http://127.0.0.1:8080/data/contacts.json` → StatusCode 200, Content con 5 contactos
- **Hallazgo:** **CRÍTICO** — Datos expuestos públicamente
- **Causa:** Sitio estático → servidor web sirve archivos estáticos sin lógica de auth
- **Mitigación obligatoria en producción:**
  1. Backend real (Node, Python, PHP, etc.) que sirva `/api/contacts` con middleware de auth
  2. `data/contacts.json` **fuera del document root** o protegido por `.htaccess` / config servidor
  3. Nunca commitear datos reales en repositorio público

---

## Matriz de Control de Acceso

| Vector de Acceso              | Protegido | Nota |
|-------------------------------|-----------|------|
| UI Dashboard (hash `#admin-dashboard`) | ✅ Client-side | Requiere flag `isAdmin` |
| `fetchContacts()` (API JS)    | ✅ Client-side | Lanza 403 si `!checkAdminRole()` |
| `data/contacts.json` (HTTP directo) | ❌ **NO** | **Público** — limitación arquitectura estática |
| `localStorage` manipulation   | ❌ **NO** | Bypass trivial client-side |

---

## Conclusión Control de Acceso

- **Client-side:** Implementación correcta para demo/entorno controlado
- **Producción:** **NO APTO** — requiere backend con auth server-side y datos fuera de document root
- **Hallazgo crítico:** `data/contacts.json` accesible públicamente (documentado como limitación conocida)