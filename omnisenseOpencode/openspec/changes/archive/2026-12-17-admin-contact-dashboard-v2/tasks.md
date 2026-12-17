# Tasks: Admin Contact Dashboard v2

## 1. Control de ramas y preparación

- [x] 1.1 (`git-release`) Crear y cambiar a la rama de funcionalidad `feature/admin-contact-dashboard-v2`; verificar con `git status` y `git branch --show-current` que la rama está activa y limpia.
- [x] 1.2 (`orchestrator`) Revisar `AGENTS.md` y el estado de OpenSpec; verificar con `openspec status --change "admin-contact-dashboard-v2"` que `proposal`, `specs`, `design` y `tasks` figuran completos.

## 2. Datos: users.json y contacts.json (backend-dev)

- [x] 2.1 (`backend-dev`) Crear `data/users.json` con al menos 2 usuarios: uno `admin` (ej. `admin@colegiosanejemplo.edu` / `admin123`) y uno `user` (ej. `user@ejemplo.com` / `user123`), ambos con `id`, `email`, `password` (texto plano para demo), `role`; verificar que el archivo es JSON válido y accesible vía `fetch('/data/users.json')`.
- [x] 2.2 (`backend-dev`) Migrar `data/contacts.json` a nueva estructura: campos `id`, `name`, `email`, `subject`, `message`, `date` (ISO 8601), `status` (`nuevo`|`leido`|`archivado`); poblar con 5+ contactos de ejemplo realistas (nombres, emails, asuntos, mensajes variados); verificar que el array es válido y los campos coinciden con la spec `contacts-management`.
- [x] 2.3 (`backend-dev`) Documentar en `docs/evidencias/backend-dev/storage-v2.md` la estructura de ambas "tablas" y cómo se simula persistencia (localStorage para sesión y estado leído); verificar revisando el archivo.

## 3. Autenticación y autorización (backend-dev + frontend-dev)

- [x] 3.1 (`backend-dev`) Actualizar `scripts/auth.js`: eliminar `ADMIN_PASSWORD` y `ADMIN_FLAG_KEY`; implementar `login(email, password)` que valide contra `users.json` (fetch + comparación texto plano), guarde en localStorage `{ userId, role, email }` y retorne `true/false`; implementar `logout()` que limpie localStorage; implementar `checkAuth()` que retorne `{ authenticated: boolean, role: 'admin'|'user'|null, userId: string|null }`; verificar probando login/logout en consola y comprobando localStorage.
- [x] 3.2 (`backend-dev`) Actualizar `scripts/api.js`: importar `checkAuth` de `auth.js`; en `fetchContacts()`, `updateContactStatus()` verificar `checkAuth().role === 'admin'` sino lanzar error 403; añadir `createContact(contactData)` sin requerir autenticación (para formulario público) que haga POST simulado (push a array en localStorage `admin_contacts` y persista); verificar con pruebas manuales: admin puede leer/escribir, user/no sesión recibe 403 en lectura/actualización, público puede crear.
- [x] 3.3 (`frontend-dev`) Crear `scripts/contact-form.js`: seleccionar `#public-contact-form`, validar campos required (nombre, email, mensaje) y formato email; en submit llamar a `api.createContact()` con `{ name, email, subject, message, date: new Date().toISOString(), status: 'nuevo' }`; mostrar loading en botón, toast Bootstrap de éxito/error; limpiar formulario en éxito; verificar enviando formulario público y comprobando que aparece en `localStorage.admin_contacts` y en dashboard admin.

## 4. Interfaz: Navbar, Login, Dashboard (frontend-dev)

- [x] 4.1 (`frontend-dev`) Actualizar `index.html`: en navbar añadir `<li id="nav-admin" class="nav-item d-none"><a class="nav-link" href="#admin-dashboard"><i class="bi bi-speedometer2 me-1"></i>Panel de Administración</a></li>`; en sección `#contacto` reemplazar info de contacto por formulario público `#public-contact-form` con campos nombre, email, asunto, mensaje y botón enviar; verificar visualmente que el botón navbar está oculto por defecto y el formulario se renderiza.
- [x] 4.2 (`frontend-dev`) Actualizar `scripts/admin-dashboard.js`: importar nuevo `auth.js`; en `initAdminDashboard()` llamar a `checkAuth()` y mostrar/ocultar `#nav-admin` según `role === 'admin'`; en login form cambiar a campos email + password (type="email" y type="password"), usar `auth.login(email, password)`; en logout usar `auth.logout()` y ocultar `#nav-admin`; mantener estados carga/vacío/error, anti-XSS (`textContent`), modal detalle, marcar como leído; verificar: admin ve botón navbar y accede a dashboard, user/no sesión no ve botón y recibe 403 al navegar a `#admin-dashboard`.
- [x] 4.3 (`frontend-dev`) Añadir listener `authchange` o función `updateNavVisibility()` en `auth.js` que dispare evento personalizado; en `admin-dashboard.js` escuchar para actualizar navbar tras login/logout sin recarga; verificar: login como admin muestra botón navbar instantáneamente, logout lo oculta.

## 5. Verificación final y validación de spec (security-qa + orchestrator)

- [x] 5.1 (`security-qa`) Auditar control de acceso: admin ve botón navbar y dashboard con datos; user ve navbar sin botón y recibe 403 en API y al navegar a `#admin-dashboard`; sin sesión igual que user; verificar anti-XSS en renderizado de contactos (público y admin) probando inyección `<script>alert(1)</script>` en campos; emitir informe en `docs/evidencias/security-qa/report-v2.md` con hallazgos y comprobaciones por escenario de los 3 specs.
- [x] 5.2 (`orchestrator`) Ejecutar `openspec validate admin-contact-dashboard-v2 --strict` y revisar que todas las casillas de `tasks.md` estén marcadas y verificadas; verificar obteniendo validación estricta sin errores.

## Workflow follow-up

- Archivar el cambio con `openspec archive admin-contact-dashboard-v2` una vez completada la implementación y verificación.
- Actualizar la documentación y evidencias del proyecto según corresponda.