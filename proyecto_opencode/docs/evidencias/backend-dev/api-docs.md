# Documentación de API - Backend Dev (Admin Contact Dashboard)

> **Nota:** Esta es una implementación de demostración **client-side** (estática). En producción, se requeriría un backend real con autenticación servidor, base de datos y validación segura.

---

## Tabla de Endpoints / Funciones

| Función | Módulo | Descripción | Requiere Admin | Retorno Exitoso |
|---------|--------|-------------|----------------|-----------------|
| `fetchContacts()` | `api.js` | Obtiene lista de contactos almacenados | **Sí** (precondición) | `Promise<Array<Contact>>` |
| `checkAdminRole()` | `auth.js` | Verifica si la sesión actual tiene rol admin | No (es la verificación) | `boolean` |
| `loginAdmin(password)` | `auth.js` | Inicia sesión de admin con contraseña | No (otorga el rol) | `boolean` |
| `logoutAdmin()` | `auth.js` | Cierra sesión de admin | No (revoca el rol) | `void` |

---

## Esquema de Respuesta Exitosa

### `fetchContacts()` → `Promise<Array<Contact>>`

```typescript
interface Contact {
  id: string;           // Identificador único (ej: timestamp o UUID)
  name: string;         // Nombre del remitente (máx. 100 chars)
  email: string;        // Correo electrónico válido (formato RFC 5322)
  message: string;      // Mensaje enviado (máx. 2000 chars)
  date: string;         // Fecha ISO 8601 (ej: "2026-01-15T10:30:00.000Z")
}
```

**Ejemplo de respuesta:**
```json
[
  {
    "id": "1705312200000",
    "name": "Juan Pérez",
    "email": "juan.perez@ejemplo.com",
    "message": "Consulta sobre matrícula 2026",
    "date": "2026-01-15T10:30:00.000Z"
  },
  {
    "id": "1705315800000",
    "name": "María García",
    "email": "maria.garcia@ejemplo.com",
    "message": "Solicitud de información sobre actividades extraescolares",
    "date": "2026-01-15T11:30:00.000Z"
  }
]
```

---

## Esquema de Errores

Todas las funciones pueden lanzar/retornar errores con la siguiente estructura:

```typescript
interface ApiError extends Error {
  status: number;  // Código HTTP simulado
}
```

| Código | Función | Causa | Acción Recomendada |
|--------|---------|-------|-------------------|
| `403` | `fetchContacts()` | `checkAdminRole()` retorna `false` | Redirigir a login de admin |
| `404` | `fetchContacts()` | Archivo `/data/contacts.json` no existe | Retornar array vacío `[]` (comportamiento normal) |
| `500` | `fetchContacts()` | Formato de datos inválido (no es array) / Error de servidor | Loggear error, mostrar mensaje genérico al usuario |
| `0` | `fetchContacts()` | Error de red / conexión fallida | Reintentar, verificar conectividad |
| `false` (retorno) | `loginAdmin()` | Contraseña incorrecta / no es string / fallo localStorage | Mostrar "Credenciales inválidas" |
| `false` (retorno) | `checkAdminRole()` | No hay sesión admin / localStorage no disponible | Tratar como usuario no autenticado |

**Ejemplo de manejo de errores:**
```javascript
try {
  const contacts = await fetchContacts();
  renderContacts(contacts);
} catch (error) {
  switch (error.status) {
    case 403:
      showLoginPrompt(); // "Acceso denegado: inicie sesión como admin"
      break;
    case 404:
      showEmptyState();  // "No hay contactos aún"
      break;
    case 500:
    case 0:
    default:
      showErrorMessage('Error al cargar contactos. Intente más tarde.');
  }
}
```

---

## Notas de Implementación

### Arquitectura Actual (Demo Client-Side)
- **Almacenamiento:** Archivo estático `/data/contacts.json` (simula base de datos)
- **Autenticación:** Flag `isAdmin` en `localStorage` + contraseña hardcodeada
- **Autorización:** Verificación client-side en `fetchContacts()` antes de `fetch()`
- **Seguridad:** **NO apta para producción** - contraseña visible en código, sin hash, sin tokens, sin HTTPS obligatorio

### Requisitos para Producción
1. **Backend real** (Node.js, Python, PHP, etc.) con:
   - Base de datos (SQL/NoSQL) para contactos
   - Endpoint `GET /api/contacts` protegido con middleware de auth
   - Endpoint `POST /api/auth/login` con bcrypt/argon2 para passwords
   - JWT o sesiones seguras (HttpOnly, Secure, SameSite)
2. **Variables de entorno** para secrets (`.env` no commiteado)
3. **Validación servidor** de entrada (sanitización, rate limiting)
4. **HTTPS obligatorio** en producción
5. **Logs de auditoría** para accesos a datos sensibles

### Flujo de Datos Actual
```
Usuario → loginAdmin(password) → localStorage.setItem('isAdmin', 'true')
    ↓
Usuario navega a dashboard → fetchContacts() → checkAdminRole() → true
    ↓
fetch('/data/contacts.json') → response.json() → Array<Contact>
    ↓
Renderizado en tabla HTML (frontend)
```

---

## Verificación de Coherencia Código-Documentación

| Aspecto | Código (`api.js` / `auth.js`) | Documentación (`api-docs.md`) | Estado |
|---------|-------------------------------|-------------------------------|--------|
| `fetchContacts()` params | Ninguno | Ninguno | ✅ Coincide |
| `fetchContacts()` retorno | `Promise<Array>` | `Promise<Array<Contact>>` | ✅ Coincide |
| `fetchContacts()` errores | `Error.status` (403, 404, 500, 0) | Tabla con mismos códigos | ✅ Coincide |
| `checkAdminRole()` retorno | `boolean` | `boolean` | ✅ Coincide |
| `loginAdmin(password)` param | `string` | `string` | ✅ Coincide |
| `loginAdmin()` retorno | `boolean` | `boolean` | ✅ Coincide |
| `logoutAdmin()` retorno | `void` | `void` | ✅ Coincide |
| Precondición admin | `if (!checkAdminRole()) throw 403` | Documentada en ambas funciones | ✅ Coincide |

---

## Archivos Relacionados

- `scripts/api.js` - Implementación de `fetchContacts()`
- `scripts/auth.js` - Implementación de `checkAdminRole()`, `loginAdmin()`, `logoutAdmin()`
- `data/contacts.json` - Almacenamiento simulado (array de contactos)
- `docs/evidencias/backend-dev/storage.md` - Documentación de almacenamiento
- `docs/evidencias/backend-dev/auth-test.md` - Pruebas de autenticación

---

*Generado como parte de la Tarea 2.3 - Documentación de API y verificación de coherencia*