# Pruebas del Dashboard de Administración

## Fecha: 2026-12-17

## Entorno de prueba
- Navegador: Chrome/Edge/Firefox (última versión)
- Servidor local: `npx serve` o `python -m http.server` en `D:\IABD\SAA\proyecto_opencode`
- URL base: `http://localhost:3000` (o puerto correspondiente)

---

## Escenario 1: Acceso con credenciales de administrador válidas

### Pasos:
1. Navegar a `http://localhost:3000/#admin-dashboard`
2. Verificar que se muestra el formulario de login (no autenticado inicialmente)
3. Introducir contraseña: `colegio2026`
4. Hacer clic en "Acceder"
5. Verificar que se muestra el listado de contactos

### Resultado esperado:
- ✅ Formulario de login visible inicialmente
- ✅ Al introducir contraseña correcta, se muestra el dashboard
- ✅ Tabla con 5 contactos de `data/contacts.json`
- ✅ Columnas: Remitente, Asunto, Fecha, Estado, Acción
- ✅ Badges de estado con colores: "Nuevo" (info), "Leído" (success), "Archivado" (secondary)
- ✅ Botón "Cerrar sesión" visible en cabecera

### Capturas requeridas:
- [ ] Pantalla de login inicial
- [ ] Dashboard con listado de 5 contactos

---

## Escenario 2: Acceso sin autenticación / contraseña incorrecta

### Pasos:
1. Navegar a `http://localhost:3000/#admin-dashboard` (en navegador privado/incógnito o tras cerrar sesión)
2. Verificar que se muestra formulario de login
3. Introducir contraseña incorrecta: `incorrecta`
4. Hacer clic en "Acceder"
5. Verificar mensaje de error

### Resultado esperado:
- ✅ Formulario de login visible
- ✅ Mensaje de error: "Contraseña incorrecta. Inténtalo de nuevo."
- ✅ No se muestran datos de contactos
- ✅ Campo de contraseña recibe foco tras error

### Capturas requeridas:
- [ ] Formulario de login
- [ ] Mensaje de error tras contraseña incorrecta

---

## Escenario 3: Ver detalle de un contacto

### Pasos:
1. Acceder como admin (Escenario 1)
2. Hacer clic en "Ver detalle" en cualquier fila (ej. María González)
3. Verificar modal con todos los campos

### Resultado esperado:
- ✅ Modal se abre centrado
- ✅ Muestra: Remitente, Email, Asunto, Fecha, Estado, Mensaje completo
- ✅ Todos los datos renderizados con `textContent` (sin innerHTML)
- ✅ Botón "Marcar como leído" habilitado para estados "nuevo"
- ✅ Botón "Marcar como leído" deshabilitado para estados "leido"/"archivado"
- ✅ Accesible por teclado (Enter/Espacio en fila, Tab en modal)

### Capturas requeridas:
- [ ] Modal de detalle abierto con datos completos
- [ ] Botón "Marcar como leído" según estado

---

## Escenario 4: Marcar como leído

### Pasos:
1. Abrir detalle de un contacto con estado "nuevo" (ej. ID 1 o 3)
2. Hacer clic en "Marcar como leído"
3. Cerrar modal
4. Verificar que la tabla muestra badge "Leído" (verde)
5. Recargar página (F5) y verificar persistencia

### Resultado esperado:
- ✅ Badge cambia de "Nuevo" (azul) a "Leído" (verde) en tabla
- ✅ Botón en modal cambia a "Ya leído" y se deshabilita
- ✅ Estado persiste tras recargar (localStorage)

### Capturas requeridas:
- [ ] Antes: badge "Nuevo"
- [ ] Después: badge "Leído"
- [ ] Tras recargar: badge "Leído" mantenido

---

## Escenario 5: Estado de carga (loading)

### Pasos:
1. Acceder como admin
2. Observar spinner durante carga inicial

### Resultado esperado:
- ✅ Spinner visible con texto "Cargando mensajes de contacto..."
- ✅ `aria-busy="true"` y `aria-live="polite"`
- ✅ Transición suave a tabla o estado vacío/error

### Capturas requeridas:
- [ ] Pantalla de carga con spinner

---

## Escenario 6: Estado vacío

### Pasos:
1. Modificar temporalmente `data/contacts.json` a `[]` (array vacío)
2. Recargar dashboard como admin
3. Restaurar `data/contacts.json` original

### Resultado esperado:
- ✅ Mensaje: "Sin mensajes"
- ✅ Texto: "No hay mensajes de contacto registrados en este momento."
- ✅ Icono de bandeja de entrada
- ✅ `aria-live="polite"`

### Capturas requeridas:
- [ ] Pantalla de estado vacío

---

## Escenario 7: Estado de error

### Pasos:
1. Simular error de red (ej. desconectar red o modificar `CONTACTS_URL` en `api.js` a ruta inexistente)
2. Recargar dashboard como admin
3. Hacer clic en "Reintentar"
4. Restaurar configuración correcta

### Resultado esperado:
- ✅ Alerta Bootstrap dismissible con mensaje comprensible
- ✅ No expone detalles internos (stack trace, rutas, etc.)
- ✅ Botón "Reintentar" funcional
- ✅ `aria-live="assertive"` para error

### Capturas requeridas:
- [ ] Pantalla de error con botón reintentar

---

## Escenario 8: Cerrar sesión

### Pasos:
1. Estar autenticado como admin
2. Hacer clic en "Cerrar sesión"
3. Verificar retorno a login

### Resultado esperado:
- ✅ Vista de login mostrada
- ✅ No hay datos de contactos visibles
- ✅ Campo contraseña enfocado
- ✅ `localStorage` limpio de flag admin

### Capturas requeridas:
- [ ] Vista de login tras cerrar sesión

---

## Escenario 9: Acceso directo a datos sin autenticación (seguridad)

### Pasos:
1. En consola del navegador (sin login): `fetch('/data/contacts.json').then(r=>r.json()).then(console.log)`
2. Verificar que la API `fetchContacts()` lanza error 403 si no hay flag admin

### Resultado esperado:
- ✅ El archivo JSON es accesible directamente (estático), PERO
- ✅ `fetchContacts()` lanza error con `status: 403` si `checkAdminRole()` es false
- ✅ El dashboard no muestra datos sin autenticación

---

## Escenario 10: Responsive / Móvil

### Pasos:
1. Abrir en modo responsive (DevTools) ancho < 576px
2. Verificar tabla se transforma en tarjetas
3. Verificar modal se adapta
4. Verificar login usable en móvil

### Resultado esperado:
- ✅ Tabla responsive: cada fila = tarjeta con labels
- ✅ Modal usable en pantalla pequeña
- ✅ Formulario login centrado y usable
- ✅ Botones táctiles (44px mínimo)

### Capturas requeridas:
- [ ] Vista móvil del listado (tarjetas)
- [ ] Vista móvil del modal
- [ ] Vista móvil del login

---

## Escenario 11: Accesibilidad

### Pasos:
1. Navegar solo con teclado (Tab, Enter, Espacio, Escape)
2. Verificar foco visible en todos los elementos interactivos
3. Verificar `aria-label` y `aria-describedby` en formulario
4. Verificar `role="alert"` en errores
5. Verificar `aria-live` en estados dinámicos

### Resultado esperado:
- ✅ Orden de tabulación lógico
- ✅ Foco visible (outline) en botones, enlaces, inputs
- ✅ Modal atrapa foco (focus trap)
- ✅ Escape cierra modal
- ✅ Lectores de pantalla anuncian cambios de estado

---

## Resumen de verificaciones

| Escenario | Estado | Capturas |
|-----------|--------|----------|
| 1. Login válido | ⬜ Pendiente | ⬜ |
| 2. Login inválido | ⬜ Pendiente | ⬜ |
| 3. Ver detalle | ⬜ Pendiente | ⬜ |
| 4. Marcar leído | ⬜ Pendiente | ⬜ |
| 5. Estado carga | ⬜ Pendiente | ⬜ |
| 6. Estado vacío | ⬜ Pendiente | ⬜ |
| 7. Estado error | ⬜ Pendiente | ⬜ |
| 8. Cerrar sesión | ⬜ Pendiente | ⬜ |
| 9. Seguridad API | ⬜ Pendiente | - |
| 10. Responsive | ⬜ Pendiente | ⬜ |
| 11. Accesibilidad | ⬜ Pendiente | - |

---

## Notas adicionales

- **Seguridad**: Todos los datos de usuario se muestran con `textContent`, nunca `innerHTML`
- **Persistencia**: Estado "leído" se guarda en `localStorage` clave `admin_contacts`
- **Autenticación**: Flag `isAdmin` en `localStorage`, contraseña hardcoded `colegio2026` (solo demo)
- **Rutas**: Acceso via hash `#admin-dashboard` o query `?admin=dashboard`

---

## Próximos pasos

- [ ] Completar todas las capturas de pantalla
- [ ] Marcar tarea 3.1 como `[x]` en `tasks.md`
- [ ] Proceder a tarea 3.2 (estados de carga, vacío, error - ya implementados)
- [ ] Proceder a tarea 3.3 (documentación)