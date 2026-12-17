# Almacenamiento de formularios de contacto (Mock)

## Ubicación
`data/contacts.json` (incluido en el repositorio como base de datos mock)

## Esquema JSON
Array de objetos con la siguiente estructura:

```json
{
  "id": "string (UUID o incremental)",
  "nombre": "string (máx. 100 caracteres)",
  "email": "string (formato email válido, máx. 150 caracteres)",
  "asunto": "string (máx. 200 caracteres)",
  "mensaje": "string (máx. 5000 caracteres)",
  "fecha": "string (ISO 8601 UTC, ej. 2026-11-15T09:30:00.000Z)",
  "estado": "enum: 'nuevo' | 'leido' | 'archivado'"
}
```

## Ejemplo de datos
El archivo contiene 5 mensajes de ejemplo realistas:
- 2 con estado `nuevo`
- 2 con estado `leido`
- 1 con estado `archivado`

Cubren casos típicos: padres consultando matrícula, tutorías, alergias en comedor; alumna proponiendo actividad; empresa solicitando convenio FP.

## Acceso desde frontend
- Ruta relativa: `fetch('/data/contacts.json')`
- Códigos de respuesta esperados:
  - `200` → array de contactos
  - `404` → array vacío `[]`
  - `500` → error genérico (no expone detalles internos)

## Autenticación y rol admin (demo)
**IMPORTANTE:** Esta implementación es un **mock client-side** para demostración.

- La "verificación de rol admin" se simula en el frontend:
  - Variable de entorno `ADMIN_PASS` (no comiteada) o flag en `localStorage`
  - La vista admin comprueba la flag antes de hacer fetch a `contacts.json`
- **En producción real** se requeriría:
  - Backend con autenticación real (JWT, sesiones, etc.)
  - Endpoint protegido que valide rol `admin` en servidor
  - Base de datos real (PostgreSQL, MongoDB, etc.) en lugar de archivo JSON estático
  - Rate limiting, logs de auditoría, cifrado en reposo

## Credenciales de prueba (documentadas, no comiteadas)
- Usuario: `admin`
- Contraseña: `colegio2026`
- Estas credenciales son solo para desarrollo/demo. En producción usar gestor de secretos y rotación periódica.

## Validaciones aplicadas (lado cliente antes de envío)
- Campos obligatorios: nombre, email, asunto, mensaje
- Longitudes máximas según esquema
- Formato email válido (regex básico)
- Sanitización/escape al renderizar en UI (prevención XSS)

## Próximos pasos para producción
1. Reemplazar `data/contacts.json` por API REST/GraphQL con BD real
2. Implementar auth servidor (ej. NextAuth, Firebase Auth, Supabase Auth)
3. Añadir middleware de autorización por rol en endpoints
4. Configurar variables de entorno seguras (`.env` no comiteado)
5. Añadir tests de integración para control de acceso