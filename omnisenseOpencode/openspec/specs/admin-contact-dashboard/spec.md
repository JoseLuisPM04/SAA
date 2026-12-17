# admin-contact-dashboard Specification

## Purpose

TBD - created by archiving change admin-contact-dashboard. Update Purpose after archive.

## Requirements

### Requirement: Acceso restringido al dashboard de formularios de contacto
El sistema DEBE permitir el acceso al dashboard de formularios de contacto y a sus datos únicamente a usuarios autenticados con rol `admin` verificado contra la tabla `users` (campo `role === 'admin'`). El acceso se deniega a usuarios con `role === 'user'` y a visitantes sin sesión.

#### Scenario: Usuario con rol admin accede al dashboard
- **WHEN** un usuario autenticado con `role === 'admin'` navega a la ruta del dashboard de contactos
- **THEN** el sistema muestra el panel con los mensajes de contacto recibidos

#### Scenario: Usuario no autenticado o sin rol admin intenta acceder
- **WHEN** un visitante no autenticado o un usuario sin rol `admin` solicita la vista o los datos de los formularios de contacto
- **THEN** el sistema deniega el acceso y responde con estado 403 sin exponer mensajes

#### Scenario: Usuario con rol user intenta acceder al dashboard
- **WHEN** un usuario autenticado con `role === 'user'` solicita la vista o los datos de los formularios de contacto
- **THEN** el sistema deniega el acceso y responde con estado 403 sin exponer mensajes

#### Scenario: Usuario sin sesión intenta acceder al dashboard
- **WHEN** un visitante no autenticado solicita la vista o los datos de los formularios de contacto
- **THEN** el sistema deniega el acceso y responde con estado 403 sin exponer mensajes

### Requirement: Listado y lectura de formularios de contacto
El dashboard DEBE mostrar los envíos de contacto recibidos y permitir consultar el detalle de cada mensaje, usando datos de la tabla `contacts` estructurada.

#### Scenario: Visualización de mensajes existentes
- **WHEN** existen formularios de contacto almacenados y el administrador carga el dashboard
- **THEN** se muestra el listado con remitente, asunto/resumen, fecha y estado, permitiendo abrir o ver el mensaje completo

#### Scenario: Sin mensajes de contacto registrados
- **WHEN** no existen formularios de contacto guardados
- **THEN** el dashboard muestra un estado vacío claro indicando que no hay mensajes disponibles

### Requirement: Manejo de errores en carga de mensajes
El sistema DEBE gestionar de forma controlada los fallos al consultar los formularios de contacto.

#### Scenario: Error al obtener los mensajes desde el origen de datos
- **WHEN** ocurre un error de red o de servidor al cargar los formularios de contacto
- **THEN** el dashboard muestra un mensaje de error comprensible sin romper la aplicación ni exponer detalles internos

### Requirement: Botón de acceso al dashboard visible solo para admins
El sistema DEBE mostrar un botón/enlace en la barra de navegación para entrar al dashboard **solo** cuando el usuario autenticado tenga `role === 'admin'`. El botón DEBE estar oculto y el acceso bloqueado para usuarios con `role === 'user'` y para visitantes sin sesión.

#### Scenario: Admin ve botón de acceso al dashboard
- **WHEN** un usuario con `role === 'admin'` tiene sesión iniciada y visualiza la navbar
- **THEN** se muestra un botón/enlace "Panel de Administración" que navega al dashboard

#### Scenario: Usuario regular no ve botón de acceso
- **WHEN** un usuario con `role === 'user'` tiene sesión iniciada y visualiza la navbar
- **THEN** no se muestra ningún botón/enlace al dashboard de administración

#### Scenario: Visitante sin sesión no ve botón de acceso
- **WHEN** un visitante sin sesión visualiza la navbar
- **THEN** no se muestra ningún botón/enlace al dashboard de administración

#### Scenario: Acceso directo a URL de dashboard sin permisos
- **WHEN** un usuario con `role === 'user'` o sin sesión navega directamente a `#admin-dashboard`
- **THEN** el sistema redirige o muestra estado de no autorizado (403) sin exponer datos
