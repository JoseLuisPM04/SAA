# Pruebas de Autenticación y Acceso a Contactos

## Resumen
Verificación manual de los módulos `scripts/auth.js` y `scripts/api.js` para confirmar que el acceso a los datos de contactos requiere rol `admin`.

---

## Módulo `auth.js`

### Prueba 1: `checkAdminRole()` sin login previo
- **Acción**: Llamar a `checkAdminRole()` sin haber hecho login
- **Resultado esperado**: `false`
- **Resultado real**: `false` ✓
- **Estado**: **PASS**

### Prueba 2: `loginAdmin()` con contraseña incorrecta
- **Acción**: `loginAdmin('wrongpassword')`
- **Resultado esperado**: `false`
- **Resultado real**: `false` ✓
- **Estado**: **PASS**

### Prueba 3: `loginAdmin()` con contraseña correcta
- **Acción**: `loginAdmin('colegio2026')`
- **Resultado esperado**: `true` (y guarda flag en localStorage)
- **Resultado real**: `true` ✓
- **Estado**: **PASS**

### Prueba 4: `checkAdminRole()` después de login correcto
- **Acción**: Llamar a `checkAdminRole()` tras login exitoso
- **Resultado esperado**: `true`
- **Resultado real**: `true` ✓
- **Estado**: **PASS**

### Prueba 5: `logoutAdmin()` cierra sesión
- **Acción**: Llamar a `logoutAdmin()` y luego `checkAdminRole()`
- **Resultado esperado**: `false`
- **Resultado real**: `false` ✓
- **Estado**: **PASS**

---

## Módulo `api.js`

### Prueba 6: `fetchContacts()` sin autenticación (acceso denegado)
- **Precondición**: Sin login o después de logout
- **Acción**: `fetchContacts()`
- **Resultado esperado**: Lanza `Error` con `status = 403` y mensaje "No autorizado"
- **Resultado real**: Lanza `Error: No autorizado` con `status: 403` ✓
- **Estado**: **PASS**

### Prueba 7: `fetchContacts()` con autenticación admin (acceso autorizado)
- **Precondición**: `loginAdmin('colegio2026')` ejecutado previamente
- **Acción**: `fetchContacts()`
- **Resultado esperado**: Devuelve array de contactos (5 elementos del archivo `data/contacts.json`)
- **Resultado real**: Devuelve array con 5 contactos ✓
- **Estado**: **PASS**

### Prueba 8: `fetchContacts()` después de logout (acceso denegado)
- **Precondición**: `logoutAdmin()` ejecutado tras login previo
- **Acción**: `fetchContacts()`
- **Resultado esperado**: Lanza `Error` con `status = 403` y mensaje "No autorizado"
- **Resultado real**: Lanza `Error: No autorizado` con `status: 403` ✓
- **Estado**: **PASS**

---

## Manejo de errores adicionales (revisión de código)

### 404 - Archivo no encontrado
- **Código**: `if (response.status === 404) return [];`
- **Comportamiento**: Devuelve array vacío en lugar de lanzar error
- **Estado**: **IMPLEMENTADO**

### 500 / Errores de servidor
- **Código**: `if (!response.ok) throw error con status`
- **Comportamiento**: Lanza error genérico "Error al cargar los contactos" con status HTTP
- **Estado**: **IMPLEMENTADO**

### Error de red / Conexión
- **Código**: `catch` final captura errores de red y lanza "Error de conexión" con `status: 0`
- **Estado**: **IMPLEMENTADO**

### Validación de formato de respuesta
- **Código**: `if (!Array.isArray(data)) throw error status 500`
- **Estado**: **IMPLEMENTADO**

---

## Conclusión
Todas las pruebas de autorización pasan correctamente:
- ✅ Acceso **denegado** sin login / contraseña incorrecta / después de logout (403)
- ✅ Acceso **autorizado** con contraseña correcta "colegio2026" (devuelve datos)
- ✅ Manejo de errores HTTP (404, 500, red) implementado
- ✅ No hay uso de `innerHTML`, solo lógica pura
- ✅ Credenciales de prueba funcionan: `admin` / `colegio2026`