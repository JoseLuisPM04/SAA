# Spec Delta: admin-dashboard

## ADDED Requirements

### Requirement: Dashboard de administración usando Supabase
El dashboard DEBE cargar contactos vía `fetchContacts()` (Supabase), mostrar estados carga/vacío/error, permitir ver detalle (modal) y marcar como leído/archivar vía `updateContactStatus()` (Supabase). Todo con anti-XSS (`textContent`).

#### Scenario: Admin accede a dashboard y ve lista de contactos
- **WHEN** un admin navega a `#admin-dashboard` con sesión activa
- **THEN** muestra estado carga → tabla con contactos (remitente, asunto, fecha, estado, botón "Ver detalle")

#### Scenario: Dashboard sin contactos (estado vacío)
- **WHEN** un admin accede y no hay contactos en BD
- **THEN** muestra estado vacío: "Sin mensajes", botón "Recargar"

#### Scenario: Error al cargar contactos (estado error)
- **WHEN** falla la carga (red, RLS 403, etc.)
- **THEN** muestra estado error con mensaje comprensible, botón "Reintentar"

#### Scenario: Admin ve detalle de contacto en modal
- **WHEN** un admin pulsa "Ver detalle" en una fila
- **THEN** abre modal con remitente, email, asunto, fecha, estado, mensaje completo (textContent)

#### Scenario: Admin marca contacto como leído desde modal
- **WHEN** en modal pulsa "Marcar como leído" en contacto 'nuevo'
- **THEN** llama `updateContactStatus(id, 'leido')`, actualiza tabla y modal, botón se deshabilita

### Requirement: Navbar admin visible solo para role=admin (tiempo real)
El botón "Panel de Administración" en navbar DEBE mostrarse/ocultarse según `role` del usuario autenticado, actualizándose SIN recarga via evento `authchange`.

#### Scenario: Login como admin muestra botón navbar instantáneamente
- **WHEN** admin hace login exitoso
- **THEN** botón `#nav-admin` aparece en navbar sin recargar página

#### Scenario: Logout oculta botón navbar instantáneamente
- **WHEN** admin hace logout
- **THEN** botón `#nav-admin` desaparece en navbar sin recargar página

#### Scenario: Login como user NO muestra botón navbar
- **WHEN** user hace login exitoso
- **THEN** botón `#nav-admin` permanece oculto

### Requirement: Formulario de registro (signup) accesible
El sistema DEBE ofrecer un formulario de registro (signup) para crear cuentas con role='user' por defecto. Puede estar en página aparte o en login de admin.

#### Scenario: Visitante se registra y queda logueado
- **WHEN** visitante completa registro con email/password válidos
- **THEN** cuenta creada en Supabase Auth + `public.users` (role='user'), sesión iniciada, redirige a inicio

#### Scenario: Usuario registrado NO ve botón admin
- **WHEN** usuario recién registrado (role='user') navega
- **THEN** navbar sin botón admin, acceso a `#admin-dashboard` denegado (403)