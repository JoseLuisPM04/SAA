# Spec Delta: user-auth

## ADDED Requirements

### Requirement: Registro de usuario (signup) con perfil en tabla users
El sistema DEBE permitir el registro de nuevos usuarios mediante email y contraseña usando Supabase Auth. Al registrarse, se DEBE crear automáticamente una fila en la tabla `public.users` con `role = 'user'` por defecto.

#### Scenario: Usuario se registra con email y contraseña válidos
- **WHEN** un visitante completa el formulario de registro con email válido y contraseña (mín 6 caracteres)
- **THEN** el sistema crea el usuario en Supabase Auth e inserta una fila en `public.users` con `id` (UUID de auth), `email`, `role='user'`, `created_at`

#### Scenario: Usuario intenta registrar email duplicado
- **WHEN** un visitante intenta registrarse con un email ya existente
- **THEN** el sistema muestra error "Email ya registrado" y no crea usuario duplicado

#### Scenario: Usuario intenta registrar con contraseña muy corta
- **WHEN** un visitante intenta registrarse con contraseña < 6 caracteres
- **THEN** el sistema muestra error de validación y no envía a Supabase

### Requirement: Login con email y contraseña (Supabase Auth)
El sistema DEBE permitir el inicio de sesión usando Supabase Auth `signInWithPassword`. Tras login exitoso, la sesión DEBE persistir y `checkAuth()` DEBE retornar `{ authenticated: true, role, userId }` leyendo el role de `public.users`.

#### Scenario: Usuario admin hace login correctamente
- **WHEN** un usuario con `role='admin'` en `public.users` introduce credenciales válidas
- **THEN** se inicia sesión, `checkAuth()` retorna `{ authenticated: true, role: 'admin', userId }`, se dispara evento `authchange`

#### Scenario: Usuario regular hace login correctamente
- **WHEN** un usuario con `role='user'` en `public.users` introduce credenciales válidas
- **THEN** se inicia sesión, `checkAuth()` retorna `{ authenticated: true, role: 'user', userId }`, se dispara evento `authchange`

#### Scenario: Usuario introduce credenciales inválidas
- **WHEN** un visitante introduce email/contraseña incorrectos
- **THEN** el sistema muestra error "Credenciales incorrectas" y no inicia sesión

### Requirement: Verificación de sesión y rol (checkAuth)
El sistema DEBE proveer `checkAuth()` que retorne el estado actual leyendo la sesión de Supabase y el role de `public.users` (o cache local sincronizado).

#### Scenario: Usuario recarga página con sesión activa
- **WHEN** un usuario autenticado recarga la página
- **THEN** `checkAuth()` retorna `{ authenticated: true, role, userId }` sin requerir login manual

#### Scenario: Usuario cierra sesión
- **WHEN** un usuario autenticado hace logout
- **THEN** `checkAuth()` retorna `{ authenticated: false, role: null, userId: null }`, se dispara evento `authchange`, navbar admin se oculta

### Requirement: Logout
El sistema DEBE permitir cerrar sesión usando Supabase Auth `signOut`, limpiando estado local.

#### Scenario: Usuario hace logout desde dashboard
- **WHEN** un usuario autenticado (admin o user) pulsa "Cerrar sesión"
- **THEN** se cierra sesión Supabase, `checkAuth()` retorna no autenticado, vista vuelve a login