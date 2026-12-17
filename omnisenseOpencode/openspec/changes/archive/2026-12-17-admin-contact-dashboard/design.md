# Design: Admin Contact Dashboard

## Context
Ver `proposal.md` (`Why` y `What Changes`) y `specs/admin-contact-dashboard/spec.md`. La aplicación web ya cuenta con una base funcional y un formulario de contacto; la implementación debe respetar la arquitectura actual y las reglas definidas en `AGENTS.md`.

## Goals / Non-Goals

**Goals:**
- Exponer la lectura de formularios de contacto solo tras verificar autenticación y rol `admin`.
- Presentar listado, detalle del mensaje y estados de carga, vacío y error en la interfaz de administración.
- Mantener la trazabilidad de la rama de Git y las especificaciones en OpenSpec.

**Non-Goals:**
- Añadir envío de respuestas por correo, flujos complejos de CRM o automatizaciones externas en este cambio.

## Decisions
- **Autorización en servidor y en interfaz:** validar el rol `admin` tanto al recuperar/servir los datos de contacto como al renderizar la vista protegida, evitando confiar solo en ocultación visual en frontend. Alternativa considerada: proteger únicamente la ruta en cliente, descartada por riesgo de exposición de datos.
- **Renderizado de texto plano escapado:** mostrar los campos del formulario de contacto como texto escapado por defecto en la UI. Alternativa considerada: renderizar HTML enriquecido enviado por el usuario, descartada por riesgo de inyección (`XSS`).
- **Rama dedicada por funcionalidad:** crear y trabajar el cambio en una rama específica gestionada por `git-release` para mantener el historial aislado. Alternativa considerada: trabajar directamente sobre la rama principal, descartada por trazabilidad y criterios del proyecto.

## Risks / Trade-offs
- *Riesgo de desajuste con el modelo o almacenamiento actual de contactos* → Mitigación: inspeccionar primero la estructura existente en el código antes de añadir rutas o consultas.
- *Riesgo de permisos insuficientes o excesivos en endpoints/vistas* → Mitigación: verificar explícitamente respuestas/comportamiento con un usuario `admin` y con un usuario sin permisos o anónimo.

## Migration Plan
1. `git-release` crea la rama de trabajo para el cambio a partir de la rama base.
2. `backend-dev` implementa o adapta el acceso protegido a los datos de contacto y su prueba/verificación correspondiente.
3. `frontend-dev` implementa la vista del dashboard y sus estados con verificación de renderizado y documentación de uso.
4. `security-qa` comprueba control de acceso, renderizado seguro y escenarios de la spec.
