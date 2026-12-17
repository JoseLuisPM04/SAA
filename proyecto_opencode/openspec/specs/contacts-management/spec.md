# contacts-management Specification

## Purpose

Gestiona el almacenamiento y consulta estructurada de formularios de contacto mediante tabla `contacts` con campos `id`, `name`, `email`, `subject`, `message`, `date`, `status`, conectando el formulario público de contacto con el dashboard de administración.

## Requirements

### Requirement: Estructura de tabla contacts
El sistema DEBE mantener una tabla `contacts` con campos: `id` (string único), `name` (string), `email` (string, email válido), `subject` (string), `message` (string), `date` (ISO 8601), `status` (`nuevo` | `leido` | `archivado`), poblada con formularios de ejemplo realistas.

#### Scenario: Tabla contacts tiene estructura correcta
- **WHEN** el sistema consulta la tabla `contacts`
- **THEN** cada registro tiene todos los campos requeridos con tipos y valores válidos

#### Scenario: Datos de ejemplo realistas existen
- **WHEN** el sistema carga `contacts` por primera vez
- **THEN** hay al menos 5 contactos de ejemplo con nombres, emails, asuntos y mensajes variados y realistas

### Requirement: Envío de formulario público de contacto
El sistema DEBE permitir que visitantes no autenticados envíen el formulario de contacto público, creando un nuevo registro en `contacts` con `status: 'nuevo'` y fecha actual.

#### Scenario: Envío exitoso de formulario público
- **WHEN** un visitante completa y envía el formulario de contacto con datos válidos
- **THEN** se crea un registro en `contacts` con `status: 'nuevo'`, fecha actual, y los datos del formulario

#### Scenario: Validación de campos obligatorios
- **WHEN** un visitante envía el formulario sin nombre, email o mensaje
- **THEN** el sistema rechaza el envío y muestra errores de validación claros

#### Scenario: Validación de formato email
- **WHEN** un visitante envía el formulario con email de formato inválido
- **THEN** el sistema rechaza el envío y muestra error de formato de email

### Requirement: Lectura de contactos solo para admin
El sistema DEBE permitir listar y leer el detalle de contactos **solo** a usuarios autenticados con `role === 'admin'`, denegando acceso a `user` y sin sesión.

#### Scenario: Admin lista contactos
- **WHEN** un usuario con `role === 'admin'` solicita la lista de contactos
- **THEN** el sistema retorna el array completo de contactos con todos sus campos

#### Scenario: Usuario regular no puede listar contactos
- **WHEN** un usuario con `role === 'user'` solicita la lista de contactos
- **THEN** el sistema responde con error 403 (no autorizado)

#### Scenario: Usuario sin sesión no puede listar contactos
- **WHEN** un visitante sin sesión solicita la lista de contactos
- **THEN** el sistema responde con error 403 (no autorizado)

### Requirement: Actualización de estado de contacto (solo admin)
El sistema DEBE permitir a usuarios con `role === 'admin'` actualizar el `status` de un contacto (`nuevo` → `leido` → `archivado`).

#### Scenario: Admin marca contacto como leído
- **WHEN** un admin actualiza el `status` de un contacto a `leido`
- **THEN** el contacto persiste con `status: 'leido'` y el cambio se refleja en el listado

#### Scenario: Usuario regular no puede actualizar estado
- **WHEN** un usuario con `role === 'user'` intenta actualizar el `status` de un contacto
- **THEN** el sistema responde con error 403 (no autorizado)
