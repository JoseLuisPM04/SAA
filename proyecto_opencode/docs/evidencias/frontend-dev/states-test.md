# Pruebas de Estados de la Interfaz - Dashboard Admin

**Fecha:** 2026-12-17  
**Responsable:** frontend-dev  
**Archivo relacionado:** `scripts/admin-dashboard.js`, `index.html`

---

## Resumen

Verificación manual de los 4 estados de la interfaz del dashboard de administración:
1. **Carga** - Spinner + mensaje + `aria-busy="true"` + `aria-live="polite"`
2. **Vacío** - Icono + mensaje + botón "Recargar" funcional
3. **Error** - Alerta `alert-danger` dismissible + mensaje + botón "Reintentar" + `aria-live="assertive"`
4. **Normal** - Listado de 5 contactos de ejemplo

La simulación se controla vía `window.__SIMULATE__` expuesto globalmente en `admin-dashboard.js`.

---

## Caso 1: Estado de Carga (Loading)

### Configuración
```javascript
// En consola del navegador (dashboard abierto y autenticado)
window.__SIMULATE__.delay = 2000;  // 2 segundos de delay
window.__SIMULATE__.empty = false;
window.__SIMULATE__.error = false;
```

### Acción
1. Recargar la página o navegar a `#admin-dashboard`
2. Iniciar sesión como admin (contraseña: `colegio2026`)

### Resultado esperado
- ✅ Spinner Bootstrap visible (`spinner-border text-primary`)
- ✅ Mensaje "Cargando mensajes de contacto..." visible
- ✅ Atributo `aria-busy="true"` en `#admin-loading`
- ✅ Atributo `aria-live="polite"` en `#admin-loading`
- ✅ Tabla, error y vacío ocultos (`d-none`)
- ✅ Tras 2s → listado de contactos visible

### Captura requerida
- Pantalla durante la carga (spinner visible)
- Pantalla tras carga completa (tabla con datos)

---

## Caso 2: Estado Vacío (Empty)

### Configuración
```javascript
// En consola del navegador (dashboard abierto y autenticado)
window.__SIMULATE__.empty = true;
window.__SIMULATE__.error = false;
window.__SIMULATE__.delay = 0;
```

### Acción
1. Click en botón "Recargar" del estado vacío **O** recargar página
2. Iniciar sesión si es necesario

### Resultado esperado
- ✅ Icono `bi-inbox` visible
- ✅ Título "Sin mensajes"
- ✅ Texto "No hay mensajes de contacto registrados en este momento."
- ✅ Botón "Recargar" visible (`btn-outline-primary`)
- ✅ `aria-live="polite"` en `#admin-empty`
- ✅ Click en "Recargar" → vuelve a cargar (spinner breve) → sigue en vacío (porque simulación sigue activa)

### Captura requerida
- Pantalla estado vacío con botón "Recargar"

---

## Caso 3: Estado de Error (Error)

### Configuración
```javascript
// En consola del navegador (dashboard abierto y autenticado)
window.__SIMULATE__.error = true;
window.__SIMULATE__.empty = false;
window.__SIMULATE__.delay = 0;
```

### Acción
1. Click en botón "Reintentar" del estado de error **O** recargar página
2. Iniciar sesión si es necesario

### Resultado esperado
- ✅ Alerta Bootstrap `alert-danger` visible
- ✅ Título "Error al cargar los mensajes"
- ✅ Mensaje comprensible: "No se pudieron cargar los mensajes. Error de conexión. Verifica tu conexión a internet."
- ✅ Botón "Reintentar" visible (`btn-sm btn-outline-danger`) con icono `bi-arrow-clockwise`
- ✅ `aria-live="assertive"` en `#admin-error`
- ✅ Role `alert` en el contenedor
- ✅ Click en "Reintentar" → spinner breve → vuelve a mostrar error (porque simulación sigue activa)

### Captura requerida
- Pantalla estado error con botón "Reintentar"

---

## Caso 4: Estado Normal (Datos de Ejemplo)

### Configuración
```javascript
// En consola del navegador (dashboard abierto y autenticado)
window.__SIMULATE__.empty = false;
window.__SIMULATE__.error = false;
window.__SIMULATE__.delay = 0;
```

### Acción
1. Recargar página o navegar a `#admin-dashboard`
2. Iniciar sesión como admin (contraseña: `colegio2026`)

### Resultado esperado
- ✅ Spinner breve (si hay latencia real) → tabla visible
- ✅ Tabla con 5 filas de contactos (datos de `data/contacts.json`)
- ✅ Columnas: Remitente (nombre + email), Asunto, Fecha, Estado (badge), Acciones (botón "Ver detalle")
- ✅ Badges de estado con colores: Nuevo (info), Leído (success), Archivado (secondary)
- ✅ Filas clickeables y accesibles por teclado (Enter/Espacio)
- ✅ Click en "Ver detalle" → modal con detalle completo (solo `textContent`, sin XSS)
- ✅ Botón "Marcar como leído" funcional en modal

### Captura requerida
- Pantalla listado completo con 5 contactos
- Modal de detalle abierto

---

## Checklist de Accesibilidad (todos los casos)

| Requisito | Carga | Vacío | Error | Normal |
|-----------|-------|-------|-------|--------|
| `aria-live` apropiado | polite | polite | assertive | polite (tabla) |
| `aria-busy` en carga | ✅ | N/A | N/A | N/A |
| Role `alert` en error | N/A | N/A | ✅ | N/A |
| Botones con `aria-label` | N/A | ✅ | ✅ | ✅ |
| Foco visible en elementos interactivos | N/A | ✅ | ✅ | ✅ |
| Contraste suficiente (WCAG AA) | ✅ | ✅ | ✅ | ✅ |
| Texto escalable (rem/em) | ✅ | ✅ | ✅ | ✅ |

---

## Cómo Restablecer a Normal

```javascript
// En consola del navegador
window.__SIMULATE__.empty = false;
window.__SIMULATE__.error = false;
window.__SIMULATE__.delay = 0;
// Luego recargar o click "Recargar"/"Reintentar"
```

---

## Evidencias (pendientes de captura por el usuario)

- [ ] `loading-state.png` - Spinner de carga visible
- [ ] `empty-state.png` - Estado vacío con botón Recargar
- [ ] `error-state.png` - Estado error con botón Reintentar
- [ ] `normal-state.png` - Listado de 5 contactos
- [ ] `modal-detail.png` - Modal de detalle abierto

---

## Notas Técnicas

- La simulación **no toca** `data/contacts.json` ni el backend
- `window.__SIMULATE__` se evalúa en `loadContacts()` antes de llamar a `fetchContacts()`
- El botón "Recargar" del estado vacío y "Reintentar" del error llaman a `handleRetry()` → `loadContacts()`
- Todos los mensajes de usuario usan `textContent` (seguro contra XSS)
- Estados controlados por `showState()` que alterna clase `d-none` de Bootstrap