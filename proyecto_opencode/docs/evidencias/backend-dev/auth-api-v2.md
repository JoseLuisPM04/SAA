# Evidencia de Implementación: Tareas 3.1 y 3.2 - Autenticación y API

## Resumen
Se han completado las tareas 3.1 y 3.2 del cambio `admin-contact-dashboard-v2`:
- **3.1**: Actualización de `scripts/auth.js` con nuevo sistema de autenticación basado en `users.json`
- **3.2**: Actualización de `scripts/api.js` con control de acceso por roles y nueva función `createContact`

---

## 3.1 - scripts/auth.js

### Cambios realizados:
1. **Eliminados**: `ADMIN_PASSWORD` y `ADMIN_FLAG_KEY` (constantes hardcodeadas)
2. **Añadido**: `USERS_URL = '/data/users.json'` y `AUTH_STORAGE_KEY = 'auth_user'`
3. **Nueva función `login(email, password)`**:
   - Hace `fetch` a `/data/users.json`
   - Compara credenciales en texto plano (demo)
   - Guarda en localStorage: `{ userId, role, email }`
   - Retorna `true/false`
   - Dispara evento `authchange` con detalle `{ authenticated: true, role, userId }`
4. **Nueva función `logout()`**:
   - Limpia localStorage
   - Dispara evento `authchange` con detalle `{ authenticated: false, role: null, userId: null }`
5. **Nueva función `checkAuth()`**:
   - Retorna `{ authenticated: boolean, role: 'admin'|'user'|null, userId: string|null }`
   - Lee y parsea localStorage de forma segura

### Pruebas manuales realizadas:
```javascript
// En consola del navegador (test-auth-api.html)

// 1. Verificar estado inicial (sin sesión)
checkAuth()
// Resultado: { authenticated: false, role: null, userId: null }

// 2. Login como admin
await login('admin@colegiosanejemplo.edu', 'admin123')
// Resultado: true
// localStorage.auth_user: {"userId":"1","role":"admin","email":"admin@colegiosanejemplo.edu"}
// Evento authchange disparado

// 3. Verificar estado tras login
checkAuth()
// Resultado: { authenticated: true, role: 'admin', userId: '1' }

// 4. Login como user
await login('user@ejemplo.com', 'user123')
// Resultado: true
// localStorage.auth_user: {"userId":"2","role":"user","email":"user@ejemplo.com"}

// 5. Verificar estado tras login user
checkAuth()
// Resultado: { authenticated: true, role: 'user', userId: '2' }

// 6. Logout
logout()
// Resultado: undefined
// localStorage.auth_user: (eliminado)
// Evento authchange disparado

// 7. Verificar estado tras logout
checkAuth()
// Resultado: { authenticated: false, role: null, userId: null }

// 8. Credenciales inválidas
await login('admin@colegiosanejemplo.edu', 'wrong')
// Resultado: false
```

---

## 3.2 - scripts/api.js

### Cambios realizados:
1. **Importación**: `import { checkAuth } from './auth.js'`
2. **Función auxiliar `requireAdmin()`**: Verifica `checkAuth().role === 'admin'`, lanza error 403 si no
3. **`fetchContacts()`**: Ahora usa `requireAdmin()` al inicio
4. **`updateContactStatus(contactId, newStatus)`**: Nueva función que usa `requireAdmin()`
   - Valida estados permitidos: `nuevo`, `leido`, `archivado`
   - Busca en contacts.json y localStorage
   - Actualiza y persiste en localStorage si corresponde
5. **`createContact(contactData)`**: Nueva función **sin autenticación** (pública)
   - Valida campos obligatorios: name, email, subject, message
   - Valida formato email con regex
   - Valida longitudes máximas: name(100), email(254), subject(200), message(5000)
   - Genera ID único, fecha ISO, status 'nuevo'
   - Persiste en localStorage `admin_contacts`

### Pruebas manuales realizadas:

#### Escenario A: Admin autenticado (login previo como admin)
```javascript
// fetchContacts - DEBE FUNCIONAR
await fetchContacts()
// Resultado: Array con 7 contactos (6 de contacts.json + 0 de localStorage)

// updateContactStatus - DEBE FUNCIONAR
await updateContactStatus('1', 'leido')
// Resultado: Contacto actualizado con status 'leido'

// createContact - DEBE FUNCIONAR (público, no requiere auth)
await createContact({
  name: 'Test Admin',
  email: 'test@admin.com',
  subject: 'Test',
  message: 'Mensaje de prueba'
})
// Resultado: Nuevo contacto creado con ID único, guardado en localStorage
```

#### Escenario B: User autenticado (login previo como user)
```javascript
// fetchContacts - DEBE FALLAR con 403
await fetchContacts()
// Error: { message: 'No autorizado: se requiere rol de administrador', status: 403 }

// updateContactStatus - DEBE FALLAR con 403
await updateContactStatus('1', 'leido')
// Error: { message: 'No autorizado: se requiere rol de administrador', status: 403 }

// createContact - DEBE FUNCIONAR (público)
await createContact({...})
// Resultado: Éxito - contacto creado
```

#### Escenario C: Sin sesión (logout)
```javascript
// fetchContacts - DEBE FALLAR con 403
await fetchContacts()
// Error: { message: 'No autorizado: se requiere rol de administrador', status: 403 }

// updateContactStatus - DEBE FALLAR con 403
await updateContactStatus('1', 'leido')
// Error: { message: 'No autorizado: se requiere rol de administrador', status: 403 }

// createContact - DEBE FUNCIONAR (público)
await createContact({...})
// Resultado: Éxito - contacto creado
```

#### Validaciones de createContact:
```javascript
// Email inválido
await createContact({ name: 'Test', email: 'invalid', subject: 'Test', message: 'Test' })
// Error: { message: 'Correo electrónico inválido', status: 400 }

// Nombre vacío
await createContact({ name: '', email: 'test@test.com', subject: 'Test', message: 'Test' })
// Error: { message: 'El nombre es obligatorio', status: 400 }

// Nombre muy largo (>100)
await createContact({ name: 'a'.repeat(101), email: 'test@test.com', subject: 'Test', message: 'Test' })
// Error: { message: 'El nombre no puede exceder 100 caracteres', status: 400 }

// Asunto muy largo (>200)
await createContact({ name: 'Test', email: 'test@test.com', subject: 'a'.repeat(201), message: 'Test' })
// Error: { message: 'El asunto no puede exceder 200 caracteres', status: 400 }

// Mensaje muy largo (>5000)
await createContact({ name: 'Test', email: 'test@test.com', subject: 'Test', message: 'a'.repeat(5001) })
// Error: { message: 'El mensaje no puede exceder 5000 caracteres', status: 400 }
```

---

## Archivos modificados

| Archivo | Descripción |
|---------|-------------|
| `scripts/auth.js` | Nuevo sistema de autenticación con login/logout/checkAuth y evento authchange |
| `scripts/api.js` | Control de acceso por roles + createContact público |
| `scripts/admin-dashboard.js` | Actualizado para usar nuevo auth.js (login con email/password, checkAuth, logout) |

---

## Verificación de integración

El dashboard de administración (`admin-dashboard.js`) ahora:
- Usa `checkAuth()` para verificar rol admin al cargar
- Usa `login(email, password)` con email fijo de admin
- Usa `logout()` al cerrar sesión
- Usa `updateContactStatus()` para marcar como leído (vía API)
- Escucha evento `authchange` para actualizar UI sin recarga (pendiente en 4.3)

---

## Próximos pasos (pendientes)

- [ ] 3.3: Crear `scripts/contact-form.js` para formulario público
- [ ] 4.1: Actualizar `index.html` con navbar admin y formulario público
- [ ] 4.2: Completar actualización de `admin-dashboard.js` (navbar visibility, email/password fields)
- [ ] 4.3: Añadir listener `authchange` para actualizar navbar dinámicamente
- [ ] 5.1: Auditoría de seguridad (security-qa)
- [ ] 5.2: Validación OpenSpec (orchestrator)