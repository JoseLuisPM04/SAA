# Documentación de la Vista y Flujo de Lectura - Dashboard de Administración

**Fecha:** 2026-12-17  
**Responsable:** frontend-dev  
**Archivos relacionados:** `index.html`, `scripts/admin-dashboard.js`, `scripts/auth.js`, `scripts/api.js`, `styles.css`  
**Evidencias de pruebas:** `docs/evidencias/frontend-dev/states-test.md`, `docs/evidencias/frontend-dev/dashboard-test.md`

---

## 1. Ruta de Acceso al Dashboard

El dashboard de administración es una sección oculta por defecto en `index.html` (línea 204) que se muestra únicamente cuando se accede mediante una de estas dos rutas:

| Método | URL de ejemplo | Detección en código (`admin-dashboard.js:550-551`) |
|--------|----------------|---------------------------------------------------|
| **Hash** | `https://dominio.com/#admin-dashboard` | `window.location.hash === '#admin-dashboard'` |
| **Query param** | `https://dominio.com/?admin=dashboard` | `window.location.search.includes('admin=dashboard')` |

**Comportamiento:**
- Si no se cumple ninguna condición, el dashboard permanece oculto (`d-none` en `admin-dashboard.js:555`).
- Al detectar la ruta, se ejecuta `initAdminDashboard()` que verifica el rol y muestra login o contenido.
- El evento `hashchange` (línea 595) permite navegación SPA sin recarga completa.

---

## 2. Flujo Completo de Lectura de Formularios

```mermaid
flowchart TD
    A[Usuario navega a #admin-dashboard] --> B{¿Flag isAdmin en localStorage?}
    B -->|No| C[Mostrar formulario login]
    B -->|Sí| D[Mostrar dashboard + cargar contactos]
    C --> E[Usuario introduce contraseña]
    E --> F{¿Contraseña = 'colegio2026'?}
    F -->|No| G[Error: Contraseña incorrecta]
    F -->|Sí| H[Guardar flag isAdmin=true en localStorage]
    H --> D
    D --> I[fetchContacts() → API verifica checkAdminRole()]
    I --> J{¿Rol admin verificado?}
    J -->|No| K[Error 403 → logout automático]
    J -->|Sí| L[Respuesta: array de contactos]
    L --> M[renderContactsTable() → listado]
    M --> N[Usuario click fila / 'Ver detalle']
    N --> O[openContactDetail() → modal Bootstrap]
    O --> P[renderContactDetail() con textContent]
    P --> Q[Usuario click 'Marcar como leído']
    Q --> R[markContactAsRead() → localStorage]
    R --> S[Actualizar tabla + modal]
    S --> T[Usuario click 'Cerrar sesión']
    T --> U[logoutAdmin() → limpiar localStorage]
    U --> C
```

### Detalle de cada paso:

| Paso | Acción | Archivo/Función | Validación |
|------|--------|-----------------|------------|
| 1 | Navegación a ruta admin | `initAdminDashboard()` | Hash o query param |
| 2 | Verificación rol previo | `checkAdminRole()` en `auth.js:32` | Flag `isAdmin === 'true'` en localStorage |
| 3 | Login (si no autenticado) | `handleLogin()` en `admin-dashboard.js:394` | Contraseña hardcoded `colegio2026` |
| 4 | Establecer sesión | `loginAdmin()` en `auth.js:60` | Guarda `isAdmin=true` en localStorage |
| 5 | Carga de contactos | `loadContacts()` → `fetchContacts()` | `api.js:47` verifica `checkAdminRole()` antes de fetch |
| 6 | Render listado | `renderContactsTable()` | Tabla con 5 columnas + badges estado |
| 7 | Ver detalle | `openContactDetail()` → `renderContactDetail()` | Modal Bootstrap, solo `textContent` |
| 8 | Marcar leído | `markContactAsRead()` | Actualiza `localStorage` clave `admin_contacts` |
| 9 | Logout | `handleLogout()` → `logoutAdmin()` | Limpia flag `isAdmin` |

---

## 3. Estados de la Interfaz Documentados

Los 4 estados están implementados en `index.html` (líneas 251-281) y controlados por `showState()` en `admin-dashboard.js:132-145`. Ver pruebas detalladas en [`states-test.md`](states-test.md).

| Estado | Elemento HTML | Clase CSS | ARIA | Trigger | Captura referencia |
|--------|---------------|-----------|------|---------|-------------------|
| **Carga** | `#admin-loading` | `.admin-loading` | `aria-busy="true"`, `aria-live="polite"` | Inicio de `loadContacts()` | `loading-state.png` |
| **Vacío** | `#admin-empty` | `.admin-empty` | `aria-live="polite"` | `contacts.length === 0` | `empty-state.png` |
| **Error** | `#admin-error` | `.admin-error` | `role="alert"`, `aria-live="assertive"` | Catch en `loadContacts()` | `error-state.png` |
| **Normal** | `#admin-table-container` | `.admin-table-container` | `aria-live="polite"` en `<tbody>` | `contacts.length > 0` | `normal-state.png` |

### Transiciones:
- **Carga → Normal**: `renderContactsTable()` llama `showState(tableContainer)`
- **Carga → Vacío**: `renderContactsTable()` detecta array vacío → `showState(emptyState)`
- **Carga → Error**: `handleLoadError()` → `showState(errorState)`
- **Error/Vacío → Carga**: Botones "Reintentar"/"Recargar" llaman `handleRetry()` → `loadContacts()`

---

## 4. Accesibilidad

### Atributos ARIA implementados

| Elemento | Atributos | Propósito |
|----------|-----------|-----------|
| `#admin-loading` | `aria-busy="true"`, `aria-live="polite"` | Anuncia carga en curso |
| `#admin-empty` | `aria-live="polite"` | Anuncia estado vacío |
| `#admin-error` | `role="alert"`, `aria-live="assertive"` | Anuncia error inmediatamente |
| `#contacts-tbody` | `aria-live="polite"` | Anuncia actualizaciones de lista |
| Filas `<tr>` | `role="button"`, `tabindex="0"`, `aria-label` | Fila clickeable accesible |
| Botones acción | `aria-label` descriptivo | Contexto para lectores de pantalla |
| `#admin-password` | `aria-describedby="password-help"`, `aria-invalid` | Ayuda y validación |
| `#login-error` | `role="alert"`, `aria-live="polite"` | Anuncia error de login |
| Modal | `aria-labelledby`, `aria-hidden`, `data-bs-focus="true"` | Modal accesible nativo Bootstrap |

### Navegación por teclado

| Componente | Teclas | Comportamiento |
|------------|--------|----------------|
| Filas tabla | `Tab` (foco), `Enter`/`Espacio` | Abre modal detalle |
| Botón "Ver detalle" | `Tab`, `Enter`/`Espacio` | Abre modal detalle |
| Modal | `Tab` (ciclo interno), `Escape` | Cierra modal (Bootstrap focus trap) |
| Formulario login | `Tab`, `Enter` (submit) | Envía formulario |
| Botones header | `Tab`, `Enter`/`Espacio` | Logout, Reintentar, Recargar |

### Foco visible
- CSS en `styles.css:196-199`: `outline: 2px solid var(--bs-primary); outline-offset: -2px;` en `tr:focus-within`
- Bootstrap 5 provee foco nativo en botones, inputs, enlaces
- Modal atrapa foco (`focus: true` en opciones Bootstrap Modal)

### Contraste y escalado
- Colores Bootstrap 5.3 (WCAG AA en modo claro/oscuro)
- Unidades `rem`/`em` en `styles.css` para escalado de texto
- Badges de estado con `color: var(--bs-*-text)` automático

---

## 5. Anti-XSS: Renderizado Seguro

**Confirmación:** Todos los datos de usuario (contactos) se renderizan **exclusivamente con `textContent`**, nunca con `innerHTML`, `document.write` ni plantillas sin escapar.

### Evidencia en código:

| Archivo | Función | Línea | Método usado |
|---------|---------|-------|--------------|
| `admin-dashboard.js` | `renderContactRow()` | 179, 182, 189, 194, 201, 210 | `textContent` |
| `admin-dashboard.js` | `renderContactDetail()` | 298, 302, 320 | `textContent` |
| `admin-dashboard.js` | `handleLoadError()` | 530 | `textContent` |
| `admin-dashboard.js` | `showLoginError()` | 430 | `textContent` |

### Defensa en profundidad (línea 152-156):
```javascript
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
```
> **Nota:** `escapeHtml` existe como utilidad defensiva pero **no se usa** en el renderizado principal porque `textContent` ya es seguro por diseño.

### Datos que NUNCA se interpretan como HTML:
- `contact.nombre`, `contact.email`, `contact.asunto`, `contact.mensaje`
- `contact.fecha` (formateada por `formatDate()`)
- Mensajes de error de API/login

---

## 6. Dependencias del Módulo

### Archivos JavaScript (ES Modules)

| Archivo | Exporta | Importado por | Responsabilidad |
|---------|---------|---------------|-----------------|
| `scripts/auth.js` | `checkAdminRole()`, `loginAdmin()`, `logoutAdmin()` | `admin-dashboard.js`, `api.js` | Autenticación/autorización client-side |
| `scripts/api.js` | `fetchContacts()` | `admin-dashboard.js` | Acceso a datos con verificación de rol |
| `scripts/admin-dashboard.js` | `initAdminDashboard()`, `loadContacts()`, `renderContactsTable()`, `openContactDetail()` | — (entry point) | Vista, estado, renderizado, interacción |

### Orden de carga en `index.html:329`:
```html
<script type="module" src="scripts/admin-dashboard.js"></script>
```
> `admin-dashboard.js` importa `auth.js` y `api.js` → carga en cascada.

### Estilos CSS (`styles.css`)

| Sección | Líneas | Qué afecta |
|---------|--------|------------|
| Variables CSS | 2-9 | Colores primarios, info, links |
| Dashboard base | 136-148 | Contenedor, header, login card |
| Tabla responsive | 178-199 | Animación, hover, foco, badges |
| Badges estado | 202-221 | Colores: nuevo (info), leído (success), archivado (secondary) |
| Modal detalle | 224-257 | Grid labels/valores, mensaje pre-wrap |
| Estados UI | 260-272 | Animaciones fadeIn/slideDown |
| Responsive <576px | 275-319 | Tabla → tarjetas, modal adaptado |
| Botones acción | 322-325 | Tamaño botón "Ver detalle" |

### Bootstrap 5.3.3 (CDN)
- CSS: `bootstrap.min.css` (línea 8)
- JS: `bootstrap.bundle.min.js` (línea 328) — incluye Popper para modal/tooltips
- Iconos: `bootstrap-icons@1.11.3` (línea 9)

---

## 7. Verificación Cruzada (Cross-Check)

| Documentado en este archivo | Implementado en | Verificación |
|----------------------------|-----------------|--------------|
| Rutas `#admin-dashboard` / `?admin=dashboard` | `admin-dashboard.js:550-551` | ✅ Coincide |
| Login → verificación rol → carga → listado | `initAdminDashboard()` + `loadContacts()` | ✅ Coincide |
| 4 estados: carga, vacío, error, normal | `index.html:251-281` + `showState()` | ✅ Coincide con `states-test.md` |
| ARIA: `aria-busy`, `aria-live`, `role="alert"` | `index.html` atributos | ✅ Coincide |
| Teclado: `Tab`, `Enter`, `Espacio`, `Escape` | `admin-dashboard.js:219-225` + Bootstrap | ✅ Coincide |
| Solo `textContent` para datos usuario | `renderContactRow()`, `renderContactDetail()` | ✅ Coincide |
| Dependencias: auth, api, admin-dashboard, styles | `import` statements + `index.html` | ✅ Coincide |
| Persistencia "leído" en localStorage | `markContactAsRead()` + `admin_contacts` | ✅ Coincide |
| Logout limpia flag y vista | `handleLogout()` + `logoutAdmin()` | ✅ Coincide |

---

## 8. Capturas de Referencia Pendientes

Según `states-test.md:159-166` y `dashboard-test.md:29-31, 50-52, 71-73, 91-94, 109-110, 127-128, 146-147, 164-165, 196-199`:

- [ ] `loading-state.png` — Spinner de carga visible
- [ ] `empty-state.png` — Estado vacío con botón Recargar
- [ ] `error-state.png` — Estado error con botón Reintentar
- [ ] `normal-state.png` — Listado de 5 contactos
- [ ] `modal-detail.png` — Modal de detalle abierto
- [ ] `login-screen.png` — Pantalla de login inicial
- [ ] `login-error.png` — Mensaje error contraseña incorrecta
- [ ] `mark-read-before.png` / `mark-read-after.png` — Badge Nuevo → Leído
- [ ] `mobile-list.png` — Vista móvil tarjetas (<576px)
- [ ] `mobile-modal.png` — Modal en móvil
- [ ] `mobile-login.png` — Login en móvil

---

## 9. Notas de Seguridad Importantes

1. **Autenticación client-side only**: El flag `isAdmin` en localStorage y contraseña hardcoded `colegio2026` son **solo para demostración**. En producción:
   - Verificación de credenciales en servidor con hash (bcrypt/argon2)
   - Tokens JWT o sesiones seguras (HttpOnly, Secure, SameSite)
   - Middleware de autorización en cada endpoint protegido

2. **API expone JSON estático**: `/data/contacts.json` es accesible directamente. La protección real está en `fetchContacts()` que verifica `checkAdminRole()` antes de devolver datos (ver `api.js:49-53`).

3. **Sin sanitización servidor**: El backend no valida/sanitiza entradas del formulario de contacto público. Eso corresponde a tarea separada.

---

## 10. Checklist Final de Tarea 3.3

- [x] Documentación creada en `docs/evidencias/frontend-dev/view-docs.md`
- [x] Ruta de acceso documentada (hash + query param)
- [x] Flujo completo documentado (login → verificación → carga → listado → detalle → marcar leído → logout)
- [x] 4 estados documentados con referencias a `states-test.md`
- [x] Accesibilidad: ARIA, teclado, foco visible, contraste
- [x] Anti-XSS: confirmación uso exclusivo `textContent`
- [x] Dependencias listadas: auth.js, api.js, admin-dashboard.js, styles.css
- [x] Cross-check verificado contra implementación real
- [x] Tarea 3.3 marcada como `[x]` en `tasks.md`