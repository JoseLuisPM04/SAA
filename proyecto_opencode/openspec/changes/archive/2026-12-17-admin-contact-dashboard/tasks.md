# Tasks: Admin Contact Dashboard

## 1. Control de ramas y preparación
- [x] 1.1 (`git-release`) Crear y cambiar a la rama de funcionalidad para `admin-contact-dashboard`; verificar con `git status` y `git branch --show-current` que la rama está activa y limpia.
- [x] 1.2 (`orchestrator`) Revisar `AGENTS.md` y el estado de OpenSpec para confirmar el alcance; verificar con `openspec status --change "admin-contact-dashboard"` que `proposal`, `specs`, `design` y `tasks` figuran completos.

## 2. Backend y acceso protegido a datos
- [x] 2.1 (`backend-dev`) Inspeccionar cómo se almacenan los formularios de contacto y cómo se verifica el rol `admin` en el proyecto; verificar identificando los puntos de entrada/datos existentes sin alterar comportamiento previo.
- [x] 2.2 (`backend-dev`) Implementar o proteger la lectura de formularios de contacto exigiendo rol `admin`, junto con pruebas/verificación de acceso autorizado y denegado; verificar ejecutando las pruebas o comprobaciones de consulta.
- [x] 2.3 (`backend-dev`) Documentar en el código/documentación del cambio la ruta o función de consulta de contactos y requisitos de rol `admin`; verificar revisando que los parámetros y respuestas queden descritos.

## 3. Interfaz del dashboard de administrador
- [x] 3.1 (`frontend-dev`) Crear la vista/ruta del dashboard de administración protegida por rol `admin` y el listado/detalle de mensajes; verificar navegando a la ruta con sesión de `admin` y con sesión no autorizada.
- [x] 3.2 (`frontend-dev`) Implementar los estados de carga, vacío y error y añadir pruebas/verificación de interfaz; verificar simulando respuesta vacía, error y datos de ejemplo.
- [x] 3.3 (`frontend-dev`) Documentar la vista y el flujo de lectura de formularios de contacto en la documentación del proyecto; verificar comprobando que la ruta y estados coinciden con lo implementado.

## 4. Verificación final y validación de spec
- [x] 4.1 (`security-qa`) Auditar control de acceso (`admin` vs no `admin`/anónimo), renderizado seguro de campos de contacto y cumplimiento de cada escenario de `specs/admin-contact-dashboard/spec.md`; verificar emitiendo el informe de revisión con hallazgos y comprobaciones.
- [x] 4.2 (`orchestrator`) Ejecutar `openspec validate admin-contact-dashboard --strict` y revisar que todas las casillas de `tasks.md` estén marcadas y verificadas; verificar obteniendo validación estricta sin errores.

## Workflow follow-up

- Archivar el cambio con `openspec archive admin-contact-dashboard` una vez completada la implementación y verificación.
- Actualizar la documentación y evidencias del proyecto según corresponda.
