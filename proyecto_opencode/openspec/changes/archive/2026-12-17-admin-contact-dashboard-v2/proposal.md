# Proposal: Admin Contact Dashboard v2

## Why

El dashboard de administración actual usa un login simple de solo contraseña (`colegio2026`) sin gestión de usuarios ni roles reales. Se necesita evolucionar a un sistema con tabla `users` (correo + contraseña + rol `admin`/`user`), una tabla `contacts` estructurada formalmente conectada al formulario público, y un botón de acceso al dashboard visible solo para usuarios autenticados con `role === 'admin'`.

## What Changes

- **BREAKING**: Sustituir el login de solo contraseña por autenticación con correo y contraseña validando contra tabla `users` y comprobando campo `role`
- **BREAKING**: Reemplazar `data/contacts.json` estático por tabla `contacts` estructurada con formularios de ejemplo realistas, conectada al formulario público de contacto
- Añadir botón/enlace visible en la navbar para entrar al dashboard **solo** cuando el usuario autenticado tenga `role === 'admin'` (oculto y bloqueado para `user` y sin sesión)
- Mantener compatibilidad con implementación existente: estados carga/vacío/error, anti-XSS con `textContent`, Bootstrap 5.3.3

## Capabilities

### New Capabilities

- `user-auth`: Autenticación y autorización basada en tabla `users` con campos `email`, `password` (hash), `role` (`admin` | `user`). Incluye login, logout, verificación de sesión y comprobación de rol.
- `contacts-management`: Gestión estructurada de formularios de contacto con tabla `contacts` (campos: `id`, `name`, `email`, `subject`, `message`, `date`, `status`). Conecta formulario público de contacto con almacenamiento y lectura en dashboard admin.

### Modified Capabilities

- `admin-contact-dashboard`: El requisito de acceso restringido cambia de "flag localStorage `isAdmin`" a "usuario autenticado con `role === 'admin'` verificado contra tabla `users`". El botón de acceso en navbar es nuevo requisito visible solo para admins.

## Impact

- **Frontend (`index.html`, `scripts/auth.js`, `scripts/admin-dashboard.js`)**: Nuevo formulario login (email+password), botón navbar condicional, lógica de sesión y rol.
- **Backend/Datos (`data/users.json`, `data/contacts.json`)**: Nuevos archivos JSON estructurados simulando tablas; `contacts.json` poblado con ejemplos realistas.
- **API (`scripts/api.js`)**: Endpoints protegidos por rol `admin` para CRUD de contactos; validación de sesión y rol en cada petición.
- **Seguridad/QA**: Verificar control de acceso por rol, anti-XSS en renderizado, pruebas de login/logout, escenarios de spec.