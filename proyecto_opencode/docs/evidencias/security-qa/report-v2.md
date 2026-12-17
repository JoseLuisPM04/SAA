# Informe de Auditoría de Seguridad y Calidad - Admin Contact Dashboard v2

**Fecha:** 2026-12-17  
**Auditor:** Security QA  
**Proyecto:** Colegio San Ejemplo  
**Cambio:** `admin-contact-dashboard-v2` (OpenSpec)  
**Versión auditada:** Commit actual (static site Bootstrap 5.3.3, auth client-side con users.json)

---

## Resumen Ejecutivo

| Área | Veredicto | Hallazgos Críticos | Hallazgos Medios | Hallazgos Bajos |
|------|-----------|-------------------|------------------|-----------------|
| Control de Acceso | ⚠️ **CONDICIONAL** | 1 (JSON público) | 1 (bypass client-side) | 0 |
| Anti-XSS / Renderizado | ✅ **PASS** | 0 | 0 | 1 (escapeHtml no usada) |
| Cumplimiento Spec (3 specs) | ✅ **PASS** | 0 | 0 | 0 |
| Secretos en Repo | ✅ **PASS** | 0 | 0 | 1 (password hardcoded en demo) |
| **GLOBAL** | ✅ **APTO PARA DEMO** | **1** | **1** | **2** |

**Conclusión:** La implementación **cumple la spec funcional v2** y es **segura contra XSS**. **NO es apta para producción** sin backend real debido a exposición de datos (`data/contacts.json` público) y auth client-side bypassable.

---

## Hallazgos Detallados

### 🔴 CRÍTICO - ACC-01: Archivo de datos público (`data/contacts.json`)
- **Archivo:** `data/contacts.json` (servido estáticamente)
- **Evidencia:** `GET /data/contacts.json` → `200 OK` con 7 contactos reales (nombres, emails, mensajes)
- **Impacto:** Fuga de datos personales (PII) de contactos — RGPD/LOPD violation
- **Causa:** Arquitectura sitio estático → servidor web sirve archivos sin auth
- **Mitigación (producción):**
  1. Mover `contacts.json` fuera de document root
  2. Crear endpoint `/api/contacts` en backend con middleware auth
  3. Servir JSON solo tras validar JWT/sesión admin
- **Referencia:** `docs/evidencias/security-qa/access-control.md` caso 5

### 🟠 MEDIO - ACC-02: Bypass de autenticación client-side
- **Archivo:** `scripts/auth.js:119-133`, `scripts/api.js:17-24`
- **Evidencia:** `localStorage.setItem('auth_user', '{"userId":"1","role":"admin","email":"..."}')` → `checkAuth()` → `{authenticated:true, role:'admin'}` → `fetchContacts()` resuelve
- **Impacto:** Cualquier usuario con acceso a DevTools puede leer contactos vía API JS
- **Causa:** Verificación de rol 100% client-side (`localStorage` flag)
- **Mitigación (producción):** Auth server-side (JWT firmado, sesión, middleware). No confiar en cliente.
- **Referencia:** `docs/evidencias/security-qa/access-control.md` caso 4

### 🟡 BAJO - XSS-01: Función `escapeHtml()` definida pero no utilizada
- **Archivo:** `scripts/admin-dashboard.js:152-156`, `scripts/contact-form.js:69-77`
- **Evidencia:** Utility existe pero renderizado usa `textContent` directamente (más seguro)
- **Impacto:** Ninguno — `textContent` es superior a `escapeHtml()` + `innerHTML`
- **Recomendación:** Eliminar código muerto o documentar como "defensa en profundidad no usada"

### 🟡 BAJO - SEC-01: Contraseñas en texto plano en `data/users.json`
- **Archivo:** `data/users.json:5,11` (`"password": "admin123"`, `"password": "user123"`)
- **Evidencia:** Passwords visibles en repo y servidas vía HTTP
- **Impacto:** Credenciales expuestas en repo y cliente — solo aceptable en demo controlado
- **Mitigación (producción):** Hash bcrypt/argon2 en server, nunca en cliente. Variables de entorno para secrets.

---

## Verificación de Secretos en Repositorio

| Check | Resultado | Detalle |
|-------|-----------|---------|
| `.gitignore` protege `.env` | ⚠️ **PARCIAL** | `.gitignore` raíz solo ignora `node_modules/`; `.opencode/.gitignore` ignora `node_modules`, `package.json`, `package-lock.json`, `bun.lock`, `.gitignore`. No hay `.env` en repo. |
| Archivos `.env` en repo | ✅ PASS | Ninguno encontrado en `proyecto_opencode/` |
| `git grep` secrets (password, token, key, secret) | ✅ PASS | Solo passwords de demo en `data/users.json`, `auth.js` (comentarios), `index.html` (labels), y docs (documentado) |
| Historial reciente (últimos 20 commits) | ✅ PASS | No secrets reales en commits recientes |
| `node_modules` en `.gitignore` | ✅ PASS | Ignorado en `.opencode/.gitignore` |

**Nota:** Las passwords `admin123` / `user123` son **intencionales para demo** y documentadas como tal. No son secretos reales filtrados.

---

## Control de Acceso - Pruebas por Escenario (Tarea 5.1)

### 1. Admin (rol admin)
| Verificación | Resultado | Evidencia |
|--------------|-----------|-----------|
| Ve botón navbar `#nav-admin` | ✅ PASS | `admin-dashboard.js:166-170` `updateNavVisibility(true)` quita `d-none`; `authchange` listener línea 635-638 |
| Accede a dashboard con datos | ✅ PASS | `initAdminDashboard()` línea 599-607: `checkAuth().role === 'admin'` → `showDashboardView()` + `loadContacts()` |
| API `fetchContacts()` funciona | ✅ PASS | `api.js:54-95` `requireAdmin()` pasa → fetch resuelve con contactos (test: ✅ PASS) |
| API `updateContactStatus()` funciona | ✅ PASS | `api.js:115-163` `requireAdmin()` pasa → actualiza estado (test: ✅ PASS) |

### 2. User (rol user)
| Verificación | Resultado | Evidencia |
|--------------|-----------|-----------|
| NO ve botón navbar `#nav-admin` | ✅ PASS | `updateNavVisibility(false)` añade `d-none`; `authchange` listener actualiza sin recarga |
| Recibe **403** en `fetchContacts()` | ✅ PASS | `api.js:17-24` `requireAdmin()` lanza `Error` con `status=403` (test: ✅ PASS) |
| Recibe **403** en `updateContactStatus()` | ✅ PASS | `api.js:116` `requireAdmin()` lanza 403 (test: ✅ PASS) |
| Al navegar a `#admin-dashboard` | ✅ PASS | `initAdminDashboard()` línea 599-610: `checkAuth().role !== 'admin'` → `showLoginView()` |

### 3. Sin sesión (anónimo)
| Verificación | Resultado | Evidencia |
|--------------|-----------|-----------|
| NO ve botón navbar `#nav-admin` | ✅ PASS | `checkAuth()` retorna `{authenticated:false, role:null}` → `updateNavVisibility(false)` |
| Recibe **403** en `fetchContacts()` | ✅ PASS | `api.js:17-24` `requireAdmin()` lanza 403 (test: ✅ PASS) |
| Recibe **403** en `updateContactStatus()` | ✅ PASS | `api.js:116` `requireAdmin()` lanza 403 (test: ✅ PASS) |
| Al navegar a `#admin-dashboard` | ✅ PASS | `initAdminDashboard()` → `showLoginView()` (no muestra datos) |

### 4. Evento `authchange` y actualización navbar sin recarga
| Verificación | Resultado | Evidencia |
|--------------|-----------|-----------|
| `auth.js` dispara `authchange` en login | ✅ PASS | `auth.js:67-69` `window.dispatchEvent(new CustomEvent('authchange', {detail:{authenticated:true, role:user.role, userId:user.id}}))` |
| `auth.js` dispara `authchange` en logout | ✅ PASS | `auth.js:97-99` `window.dispatchEvent(new CustomEvent('authchange', {detail:{authenticated:false, role:null, userId:null}}))` |
| `admin-dashboard.js` escucha y actualiza navbar | ✅ PASS | `admin-dashboard.js:635-638` `window.addEventListener('authchange', ...)` → `updateNavVisibility(isAdmin)` |

---

## Anti-XSS - Renderizado Seguro (Tarea 5.1)

### Prueba de inyección XSS en campos de contactos

**Payloads probados:**
- `<script>alert(1)</script>` en `name`
- `<img src=x onerror=alert(1)>` en `subject`
- `<svg onload=alert(1)>` en `message`

### Formulario público (`contact-form.js`)
| Campo | Método de render | Resultado |
|-------|------------------|-----------|
| name, email, subject, message | Validación + `createContact()` → localStorage | ✅ PASS - Datos guardados como texto plano, sin ejecución |

### Dashboard Admin - Lista (`renderContactRow`, líneas 181-243)
| Campo | Fuente | Método | Línea | Resultado |
|-------|--------|--------|-------|-----------|
| `contact.name` | contacts.json | `textContent` | 193 | ✅ PASS - Se muestra literal `<script>alert(1)</script>` |
| `contact.email` | contacts.json | `textContent` | 196 | ✅ PASS |
| `contact.subject` | contacts.json | `textContent` | 203 | ✅ PASS |
| `contact.date` | contacts.json | `textContent` (via `formatDate`) | 208 | ✅ PASS |
| `contact.status` | contacts.json | `textContent` (via `getEstadoText`) | 215 | ✅ PASS |

### Dashboard Admin - Modal detalle (`renderContactDetail`, líneas 291-340)
| Campo | Fuente | Método | Línea | Resultado |
|-------|--------|--------|-------|-----------|
| `contact.name` | contacts.json | `textContent` | 316 | ✅ PASS |
| `contact.email` | contacts.json | `textContent` | 316 | ✅ PASS |
| `contact.subject` | contacts.json | `textContent` | 316 | ✅ PASS |
| `contact.date` | contacts.json | `textContent` | 316 | ✅ PASS |
| `contact.status` | contacts.json | `textContent` | 316 | ✅ PASS |
| `contact.message` | contacts.json | `textContent` | 334 | ✅ PASS |

### Análisis de `innerHTML` en código (admin-dashboard.js)
| Línea | Código | Contexto | ¿Datos usuario? | Veredicto |
|-------|--------|----------|-----------------|-----------|
| 155 | `return div.innerHTML;` | `escapeHtml()` utility | No (input controlado) | ✅ Seguro - no usada en flujo principal |
| 250 | `elements.contactsTbody.innerHTML = '';` | Limpiar tabla | No | ✅ Seguro - string vacío |
| 292 | `elements.modalBody.innerHTML = '';` | Limpiar modal | No | ✅ Seguro - string vacío |
| 349 | `elements.btnMarkRead.innerHTML = '...'` | Botón estado leído | No (HTML estático) | ✅ Seguro - hardcoded |
| 354 | `elements.btnMarkRead.innerHTML = '...'` | Botón estado nuevo | No (HTML estático) | ✅ Seguro - hardcoded |
| 496 | `elements.contactsTbody.innerHTML = '';` | Limpiar en logout | No | ✅ Seguro - string vacío |

**Conclusión XSS:** ✅ **PASS** — 0 APIs inseguras con datos de usuario. 100% `textContent` en renderizado. Inyección HTML/JS se muestra como texto plano, no ejecuta.

---

## Cumplimiento de Especificaciones (3 Specs v2)

### Spec: `admin-contact-dashboard` (5 escenarios)
| Requisito | Escenario | Estado | Evidencia |
|-----------|-----------|--------|-----------|
| Acceso restringido admin | Admin accede → ve panel | ✅ PASS | `admin-dashboard.js:599-607`, `api.js:54-95` |
| Acceso restringido admin | User/sin sesión → denegado 403 | ✅ PASS | `admin-dashboard.js:608-610`, `api.js:17-24` |
| Botón navbar solo admin | Admin ve botón | ✅ PASS | `admin-dashboard.js:166-170`, `authchange` listener |
| Botón navbar solo admin | User/sin sesión no ve botón | ✅ PASS | `updateNavVisibility(false)` |
| Acceso directo URL sin permisos | User/sin sesión → 403/login | ✅ PASS | `initAdminDashboard()` línea 599-610 |
| Listado y lectura | Con mensajes → listado + modal | ✅ PASS | `renderContactRow`, `renderContactDetail` |
| Listado y lectura | Sin mensajes → estado vacío | ✅ PASS | `renderContactsTable` línea 252-255, `__SIMULATE__.empty` |
| Manejo errores | Error carga → mensaje amigable | ✅ PASS | `handleLoadError` línea 546-568, `__SIMULATE__.error` |

### Spec: `contacts-management` (7 escenarios)
| Requisito | Escenario | Estado | Evidencia |
|-----------|-----------|--------|-----------|
| Estructura tabla contacts | Campos correctos | ✅ PASS | `data/contacts.json` tiene id, name, email, subject, message, date, status |
| Datos ejemplo realistas | 5+ contactos variados | ✅ PASS | 7 contactos en `data/contacts.json` |
| Envío formulario público | Crea registro status:nuevo | ✅ PASS | `api.js:191-274` `createContact()` (test: ✅ PASS) |
| Validación campos obligatorios | Rechaza sin nombre/email/mensaje | ✅ PASS | `api.js:199-223` (tests: ✅ PASS) |
| Validación formato email | Rechaza email inválido | ✅ PASS | `api.js:207-211` `isValidEmail()` (test: ✅ PASS) |
| Lectura solo admin | Admin lista contactos | ✅ PASS | `fetchContacts()` con admin (test: ✅ PASS) |
| Lectura solo admin | User/sin sesión → 403 | ✅ PASS | `requireAdmin()` lanza 403 (tests: ✅ PASS) |
| Actualización estado solo admin | Admin marca leído | ✅ PASS | `updateContactStatus()` con admin (test: ✅ PASS) |
| Actualización estado solo admin | User → 403 | ✅ PASS | `requireAdmin()` lanza 403 (test: ✅ PASS) |

### Spec: `user-auth` (7 escenarios)
| Requisito | Escenario | Estado | Evidencia |
|-----------|-----------|--------|-----------|
| Usuario admin existe | Tabla users tiene admin | ✅ PASS | `data/users.json:3-7` role:admin |
| Usuario regular existe | Tabla users tiene user | ✅ PASS | `data/users.json:9-13` role:user |
| Login exitoso credenciales válidas | Inicia sesión + sesión | ✅ PASS | `auth.js:37-75` `login()` (tests: ✅ PASS) |
| Login fallido contraseña incorrecta | Deniega acceso | ✅ PASS | `auth.js:49-52` (test: ✅ PASS) |
| Login fallido email inexistente | Deniega sin revelar existencia | ✅ PASS | `auth.js:49-52` (test: ✅ PASS) |
| Verificación sesión/rol | `checkAuth()` retorna rol correcto | ✅ PASS | `auth.js:119-134` (tests: ✅ PASS) |
| Logout | Limpia sesión | ✅ PASS | `auth.js:89-100` `logout()` (tests: ✅ PASS) |

**Veredicto Spec Compliance:** ✅ **100% CUMPLIMIENTO** — 19/19 escenarios PASS

---

## Manejo de Errores - Sin Exposición de Detalles Internos

| Escenario | Mensaje mostrado | Detalles internos expuestos |
|-----------|------------------|----------------------------|
| 403 (no admin) | "No tienes permisos de administrador" | ❌ No |
| 404 (archivo no encontrado) | "No se encontró la fuente de datos" | ❌ No |
| 0 (error red) | "Error de conexión. Verifica tu conexión a internet" | ❌ No |
| 500 (error servidor) | "Error interno del servidor. Inténtalo más tarde" | ❌ No |
| Validación 400 | Mensaje específico del campo | ❌ No |

**Evidencia:** `admin-dashboard.js:546-568` `handleLoadError()` mapea `error.status` a mensajes user-friendly sin stack traces, URLs internas, queries, ni claves.

---

## Pruebas Automatizadas Ejecutadas

### `test-security.mjs` (18 tests)
```
✅ PASS: checkAuth sin sesión
✅ PASS: Login admin exitoso
✅ PASS: fetchContacts como admin
✅ PASS: Logout admin
✅ PASS: Login user exitoso
✅ PASS: fetchContacts como user (debe fallar 403)
✅ PASS: updateContactStatus como user (debe fallar 403)
✅ PASS: Logout user
✅ PASS: fetchContacts sin sesión (debe fallar 403)
✅ PASS: createContact público (sin auth)
✅ PASS: createContact con payload XSS
✅ PASS: Login con contraseña incorrecta
✅ PASS: Login con email inexistente
✅ PASS: createContact sin nombre (debe fallar 400)
✅ PASS: createContact email inválido (debe fallar 400)
✅ PASS: createContact sin mensaje (debe fallar 400)
✅ PASS: updateContactStatus estado inválido (debe fallar 400)
✅ PASS: updateContactStatus contacto inexistente (debe fallar 404)
=== RESUMEN: 18 PASS, 0 FAIL ===
```

### `test-xss-render.mjs`
```
=== TEST XSS RENDERING ===
--- Tabla (renderContactRow) ---
Nombre (textContent): <script>alert("xss")</script>
Asunto (textContent): <img src=x onerror=alert(1)>
--- Modal (renderContactDetail) ---
Remitente: <script>alert("xss")</script>
Mensaje: <svg onload=alert(1)>
=== RESULTADO XSS ===
✅ PASS: Solo se usa textContent para datos de usuario. No hay riesgo XSS.
=== TEST NAVBAR VISIBILITY ===
Admin (isAdmin=true): botón visible = true
User (isAdmin=false): botón oculto = true
Sin sesión (isAdmin=false): botón oculto = true
✅ PASS: Navbar visibility correcta (solo admin ve botón)
```

---

## Limitaciones Conocidas (Arquitectura Estática)

| Limitación | Descripción | Riesgo | Mitigación Producción |
|------------|-------------|--------|----------------------|
| JSON público | `data/contacts.json` servido sin auth | **CRÍTICO** — Fuga PII | Backend API + auth middleware |
| Auth client-side | `localStorage` flag verificable/bypassable | **ALTO** — Escalada privilegio | JWT server-side, HttpOnly cookies |
| Passwords en texto plano | `data/users.json` con passwords plano | **ALTO** — Credential stuffing | Hash bcrypt/argon2 en server |
| Sin rate limiting | Login sin protección fuerza bruta | **MEDIO** | Rate limit, CAPTCHA, lockout |
| Sin HTTPS obligatorio | Credenciales via HTTP plano | **MEDIO** — MITM | HSTS, TLS obligatorio |
| Sin logs auditoría | No trazabilidad accesos | **BAJO** — Forense | Audit log server-side |

---

## Veredicto Final

| Entorno | Apto | Condiciones |
|---------|------|-------------|
| **Demo / Desarrollo / Entorno controlado** | ✅ **SÍ** | Funcionalidad completa, sin XSS, spec cumplida |
| **Staging / Pre-producción** | ⚠️ **CON RESTRICCIONES** | Requiere: backend mock con auth, JSON fuera de docroot |
| **Producción** | ❌ **NO** | Requiere reescritura: backend real, auth server-side, HTTPS, rate limiting, auditoría |

---

## Archivos de Evidencia Generados/Actualizados

| Archivo | Descripción |
|---------|-------------|
| `docs/evidencias/security-qa/report-v2.md` | **Este archivo** — informe consolidado v2 |
| `docs/evidencias/security-qa/access-control.md` | Auditoría completa control de acceso (5 casos) |
| `docs/evidencias/security-qa/xss-audit.md` | Auditoría anti-XSS (renderizado, innerHTML, prueba inyección) |
| `docs/evidencias/security-qa/spec-compliance.md` | Trazabilidad 19 escenarios (3 specs) → código → test |

---

**Firma:** Security QA  
**Fecha:** 2026-12-17  
**Estado:** Auditoría completada — Tarea 5.1 lista para marcar `[x]`