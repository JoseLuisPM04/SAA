# Estructura de almacenamiento v2 - Backend Dev

## Tabla `users` (`data/users.json`)

Simula la tabla de usuarios para autenticación. Se accede vía `fetch('/data/users.json')`.

### Campos

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | string | Identificador único (ej. "1", "2") |
| `email` | string | Email del usuario (único), usado para login |
| `password` | string | Contraseña en **texto plano** (solo demo; en producción: hash bcrypt/argon2) |
| `role` | string | Rol: `"admin"` o `"user"` |

### Datos de ejemplo

```json
[
  { "id": "1", "email": "admin@colegiosanejemplo.edu", "password": "admin123", "role": "admin" },
  { "id": "2", "email": "user@ejemplo.com", "password": "user123", "role": "user" }
]
```

### Validación

- JSON válido verificado con `JSON.parse()`
- Accesible vía `fetch('/data/users.json')` desde el navegador (servido como archivo estático)

---

## Tabla `contacts` (`data/contacts.json`)

Simula la tabla de contactos/envios del formulario público. Se accede vía `fetch('/data/contacts.json')` para lectura inicial; las escrituras (nuevos contactos) y actualizaciones de estado se persisten en `localStorage` bajo la clave `admin_contacts`.

### Campos

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | string | Identificador único (ej. "1".."7") |
| `name` | string | Nombre completo del remitente |
| `email` | string | Email del remitente (formato válido) |
| `subject` | string | Asunto del mensaje |
| `message` | string | Cuerpo del mensaje |
| `date` | string | Fecha ISO 8601 (ej. `"2026-11-15T09:30:00.000Z"`) |
| `status` | string | Estado: `"nuevo"` \| `"leido"` \| `"archivado"` |

### Datos de ejemplo (7 contactos)

```json
[
  { "id": "1", "name": "María González", "email": "maria.gonzalez@email.com", "subject": "Información sobre matrícula 2026-2027", "message": "...", "date": "2026-11-15T09:30:00.000Z", "status": "nuevo" },
  { "id": "2", "name": "Carlos Ruiz", "email": "carlos.ruiz.padre@email.com", "subject": "Reunión tutoría trimestral", "message": "...", "date": "2026-11-20T14:45:00.000Z", "status": "leido" },
  { "id": "3", "name": "Ana Martínez", "email": "ana.martinez.alumna@email.com", "subject": "Propuesta actividad extraescolar robótica", "message": "...", "date": "2026-11-22T16:20:00.000Z", "status": "nuevo" },
  { "id": "4", "name": "Javier López", "email": "javier.lopez@empresa.com", "subject": "Colaboración empresa-colegio prácticas FP", "message": "...", "date": "2026-11-25T11:10:00.000Z", "status": "archivado" },
  { "id": "5", "name": "Laura Fernández", "email": "laura.fernandez.madre@email.com", "subject": "Consulta sobre menú comedor alergias", "message": "...", "date": "2026-11-28T10:00:00.000Z", "status": "leido" },
  { "id": "6", "name": "Pedro Sánchez", "email": "pedro.sanchez@familia.org", "subject": "Solicitud beca comedor", "message": "...", "date": "2026-12-01T08:15:00.000Z", "status": "nuevo" },
  { "id": "7", "name": "Isabel Torres", "email": "isabel.torres.profesora@colegio.edu", "subject": "Incidencia material aula 203", "message": "...", "date": "2026-12-02T07:30:00.000Z", "status": "leido" }
]
```

### Validación

- JSON válido verificado con `JSON.parse()`
- Todos los objetos tienen los 7 campos requeridos
- `status` solo toma valores del enum permitido
- `date` es ISO 8601 válido (`new Date(date).toISOString() === date`)

---

## Simulación de persistencia

### 1. Lectura inicial (seed data)
- `data/users.json` y `data/contacts.json` se sirven como archivos estáticos
- `scripts/api.js` hace `fetch('/data/contacts.json')` al cargar el dashboard
- `scripts/auth.js` hace `fetch('/data/users.json')` al intentar login

### 2. Sesión de usuario (autenticación)
- `auth.login(email, password)` valida contra `users.json`
- En éxito, guarda en `localStorage`:
  ```js
  { userId: "1", role: "admin", email: "admin@colegiosanejemplo.edu" }
  ```
  Clave: `auth_user`
- `auth.checkAuth()` lee `localStorage.auth_user` y retorna `{ authenticated, role, userId }`
- `auth.logout()` elimina `localStorage.auth_user`

### 3. Contactos: escrituras y actualizaciones de estado
- **Crear contacto (público)**: `api.createContact(data)` 
  - Lee `localStorage.admin_contacts` (array) o inicializa con `[]`
  - Añade nuevo contacto con `id` autoincremental, `status: "nuevo"`, `date: new Date().toISOString()`
  - Guarda array actualizado en `localStorage.admin_contacts`
- **Leer contactos (admin)**: `api.fetchContacts()`
  - Combina `data/contacts.json` (seed) + `localStorage.admin_contacts` (nuevos/actualizados)
  - Prioriza versión de `localStorage` por `id` (merge)
- **Actualizar estado (admin)**: `api.updateContactStatus(id, status)`
  - Busca en `localStorage.admin_contacts` o crea entrada desde seed
  - Actualiza `status` y guarda en `localStorage.admin_contacts`

### 4. Claves localStorage usadas

| Clave | Contenido |
|-------|-----------|
| `auth_user` | `{ userId, role, email }` — sesión actual |
| `admin_contacts` | `Contact[]` — contactos creados/actualizados en cliente |

### 5. Notas de seguridad (demo)
- Contraseñas en texto plano en `users.json` — **solo para demostración**
- En producción: hash (bcrypt/argon2) + validación en servidor + HTTPS
- `localStorage` accesible desde consola — no apto para datos sensibles reales
- Control de acceso real debe hacerse en backend (API + BD), no solo client-side

---

## Verificación realizada

- ✅ `data/users.json`: JSON válido, 2 usuarios, campos correctos, accesible vía fetch
- ✅ `data/contacts.json`: JSON válido, 7 contactos, estructura nueva (name/email/subject/message/date/status), valores de status válidos, fechas ISO 8601
- ✅ Documentación completa en este archivo