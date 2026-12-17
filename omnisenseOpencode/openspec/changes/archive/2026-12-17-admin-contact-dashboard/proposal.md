# Proposal: Admin Contact Dashboard

## Why
El proyecto necesita un panel de administración protegido para consultar y gestionar los formularios de contacto recibidos en la aplicación web, coordinando el trabajo mediante un sistema multiagente en OpenCode y trazabilidad en OpenSpec.

## What Changes
- Incorporar una vista y ruta de administración para listar, leer y filtrar mensajes enviados desde el formulario de contacto.
- Exponer o adaptar el acceso a los datos de contacto únicamente para usuarios autenticados con rol de administrador.
- Gestionar el cambio en su propia rama de Git y con seguimiento de tareas repartidas entre los agentes especializados.

## Capabilities
- `admin-contact-dashboard`: Acceso restringido a administradores, listado y lectura detallada de envíos de contacto, filtros/estados básicos y manejo de estados de carga, vacío, error y sin permisos.

## Impact
- Frontend: nueva vista/sección de administración y componentes de lectura de mensajes.
- Backend / Datos: consulta y/o endpoint protegido de lectura de formularios de contacto con control de rol `admin`.
- Seguridad y QA: verificación de autorización, saneamiento/visualización segura del contenido de los mensajes y pruebas del flujo.