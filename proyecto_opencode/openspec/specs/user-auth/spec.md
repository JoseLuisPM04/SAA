# user-auth Specification

## Purpose

Gestiona la autenticación y autorización de usuarios mediante tabla `users` con correo, contraseña hasheada y rol (`admin` | `user`), permitiendo login, logout, verificación de sesión y comprobación de permisos por rol.

## Requirements

### Requirement: Registro y almacenamiento de usuarios
El sistema DEBE mantener una tabla `users` con campos `id`, `email` (único), `passwordHash` y `role` (`admin` | `user`), poblada con al menos un usuario administrador y uno regular para pruebas.

#### Scenario: Usuario admin existe en la tabla
- **WHEN** el sistema consulta la tabla `users`
- **THEN** existe al menos un registro con `role === 'admin'` y `email` válido

#### Scenario: Usuario regular existe en la tabla
- **WHEN** el sistema consulta la tabla `users`
- **THEN** existe al menos un registro con `role === 'user'` y `email` válido

### Requirement: Login con correo y contraseña
El sistema DEBE permitir autenticar usuarios validando correo y contraseña contra la tabla `users`, estableciendo una sesión que persista el `userId` y `role` del usuario autenticado.

#### Scenario: Login exitoso con credenciales válidas
- **WHEN** un usuario proporciona `email` y `password` que coinciden con un registro en `users`
- **THEN** el sistema inicia sesión, almacena `userId` y `role` en la sesión, y permite acceso a recursos según el rol

#### Scenario: Login fallido con contraseña incorrecta
- **WHEN** un usuario proporciona `email` correcto pero `password` incorrecto
- **THEN** el sistema deniega el acceso y no establece sesión

#### Scenario: Login fallido con email inexistente
- **WHEN** un usuario proporciona `email` que no existe en `users`
- **THEN** el sistema deniega el acceso y no establece sesión (sin revelar si el email existe)

### Requirement: Verificación de sesión y rol
El sistema DEBE exponer una función para comprobar si hay una sesión activa y obtener el `role` del usuario autenticado, usada para decisiones de autorización en frontend y backend.

#### Scenario: Sesión activa con rol admin
- **WHEN** un usuario con `role === 'admin'` tiene sesión iniciada
- **THEN** `checkAuth()` retorna `{ authenticated: true, role: 'admin', userId: string }`

#### Scenario: Sesión activa con rol user
- **WHEN** un usuario con `role === 'user'` tiene sesión iniciada
- **THEN** `checkAuth()` retorna `{ authenticated: true, role: 'user', userId: string }`

#### Scenario: Sin sesión activa
- **WHEN** no hay sesión iniciada (localStorage vacío o expirado)
- **THEN** `checkAuth()` retorna `{ authenticated: false, role: null, userId: null }`

### Requirement: Logout
El sistema DEBE permitir cerrar sesión, limpiando todos los datos de autenticación del almacenamiento local.

#### Scenario: Cierre de sesión exitoso
- **WHEN** un usuario autenticado invoca `logout()`
- **THEN** la sesión se destruye y `checkAuth()` retorna `{ authenticated: false, role: null, userId: null }`
