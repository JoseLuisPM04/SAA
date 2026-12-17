/**
 * Dashboard de Administración - Colegio San Ejemplo
 * Maneja la vista protegida para administradores: login, listado y detalle de contactos.
 * 
 * @module admin-dashboard
 */

import { checkAuth, signIn, signOut } from './auth.js';
import { fetchContacts, updateContactStatus } from './api.js';

// ========================================
// Estado de la aplicación
// ========================================
let currentContacts = [];
let selectedContactId = null;

// ========================================
// Elementos del DOM
// ========================================
const elements = {
  // Secciones principales
  dashboard: document.getElementById('admin-dashboard'),
  loginSection: document.getElementById('admin-login'),
  contentSection: document.getElementById('admin-content'),
  
  // Login
  loginForm: document.getElementById('login-form'),
  loginEmail: document.getElementById('admin-email'),
  loginPassword: document.getElementById('admin-password'),
  loginError: document.getElementById('login-error'),
  btnLogin: document.getElementById('btn-login'),
  btnLoginText: document.querySelector('#btn-login .btn-text'),
  btnLoginLoading: document.querySelector('#btn-login .btn-loading'),
  
  // Logout
  btnLogout: document.getElementById('btn-logout'),
  
  // Navbar admin link
  navAdmin: document.getElementById('nav-admin'),
  
  // Estados
  loadingState: document.getElementById('admin-loading'),
  errorState: document.getElementById('admin-error'),
  errorMessage: document.getElementById('admin-error-message'),
  emptyState: document.getElementById('admin-empty'),
  tableContainer: document.getElementById('admin-table-container'),
  btnRetry: document.getElementById('btn-retry'),
  btnEmptyReload: document.getElementById('btn-empty-reload'),
  
  // Tabla
  contactsTbody: document.getElementById('contacts-tbody'),
  
  // Modal detalle
  modal: document.getElementById('contactDetailModal'),
  modalBody: document.getElementById('contact-detail-body'),
  btnMarkRead: document.getElementById('btn-mark-read'),
};

// ========================================
// Simulación para pruebas (expuesta globalmente)
// ========================================
/**
 * Objeto de simulación para pruebas de estados de la interfaz.
 * Permite a security-qa y desarrolladores probar sin tocar data/contacts.json.
 * 
 * @type {Object}
 * @property {boolean} empty - Si true, simula respuesta vacía (array [])
 * @property {boolean} error - Si true, simula error de red (status 0)
 * @property {number} delay - Delay en ms para simular carga (default: 0)
 */
window.__SIMULATE__ = {
  empty: false,
  error: false,
  delay: 0
};

// Bootstrap Modal instance
let contactModal = null;

// ========================================
// Utilidades
// ========================================

/**
 * Formatea una fecha ISO a formato legible en español
 * @param {string} isoDate - Fecha en formato ISO 8601
 * @returns {string} Fecha formateada
 */
function formatDate(isoDate) {
  try {
    const date = new Date(isoDate);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return isoDate;
  }
}

/**
 * Obtiene la clase CSS para el badge de estado
 * @param {string} estado - Estado del contacto
 * @returns {string} Clase CSS
 */
function getEstadoBadgeClass(estado) {
  switch (estado) {
    case 'nuevo': return 'badge-estado badge-estado-nuevo';
    case 'leido': return 'badge-estado badge-estado-leido';
    case 'archivado': return 'badge-estado badge-estado-archivado';
    default: return 'badge-estado bg-secondary';
  }
}

/**
 * Obtiene el texto legible para el estado
 * @param {string} estado - Estado del contacto
 * @returns {string} Texto legible
 */
function getEstadoText(estado) {
  switch (estado) {
    case 'nuevo': return 'Nuevo';
    case 'leido': return 'Leído';
    case 'archivado': return 'Archivado';
    default: return estado;
  }
}

/**
 * Muestra un elemento y oculta sus hermanos de estado
 * @param {HTMLElement} elementToShow - Elemento a mostrar
 */
function showState(elementToShow) {
  const states = [
    elements.loadingState,
    elements.errorState,
    elements.emptyState,
    elements.tableContainer
  ];
  
  states.forEach(state => {
    if (state) {
      state.classList.toggle('d-none', state !== elementToShow);
    }
  });
}

/**
 * Escapa HTML para prevenir XSS (aunque usamos textContent, esto es defensa en profundidad)
 * @param {string} text - Texto a escapar
 * @returns {string} Texto escapado
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Actualiza la visibilidad del enlace de admin en el navbar
 * @param {boolean} isAdmin - Si el usuario actual es admin
 */
function updateNavVisibility(isAdmin) {
  if (elements.navAdmin) {
    elements.navAdmin.classList.toggle('d-none', !isAdmin);
  }
}

// ========================================
// Renderizado
// ========================================

/**
 * Renderiza una fila de la tabla de contactos
 * @param {Object} contact - Objeto contacto
 * @returns {HTMLTableRowElement} Fila creada
 */
function renderContactRow(contact) {
  const tr = document.createElement('tr');
  tr.tabIndex = 0;
  tr.dataset.contactId = contact.id;
  tr.setAttribute('role', 'button');
  tr.setAttribute('aria-label', `Ver detalle de mensaje de ${contact.name}`);
  
  // Remitente
  const tdRemitente = document.createElement('td');
  tdRemitente.setAttribute('data-label', 'Remitente');
  const remitenteDiv = document.createElement('div');
  remitenteDiv.className = 'fw-medium';
  remitenteDiv.textContent = contact.name;
  const emailSmall = document.createElement('small');
  emailSmall.className = 'text-body-secondary d-block';
  emailSmall.textContent = contact.email;
  remitenteDiv.appendChild(emailSmall);
  tdRemitente.appendChild(remitenteDiv);
  
  // Asunto
  const tdAsunto = document.createElement('td');
  tdAsunto.setAttribute('data-label', 'Asunto');
  tdAsunto.textContent = contact.subject;
  
  // Fecha
  const tdFecha = document.createElement('td');
  tdFecha.setAttribute('data-label', 'Fecha');
  tdFecha.textContent = formatDate(contact.date);
  
  // Estado
  const tdEstado = document.createElement('td');
  tdEstado.setAttribute('data-label', 'Estado');
  const badge = document.createElement('span');
  badge.className = getEstadoBadgeClass(contact.status);
  badge.textContent = getEstadoText(contact.status);
  tdEstado.appendChild(badge);
  
  // Acción
  const tdAccion = document.createElement('td');
  tdAccion.setAttribute('data-label', 'Acciones');
  const btnVer = document.createElement('button');
  btnVer.type = 'button';
  btnVer.className = 'btn btn-sm btn-outline-primary btn-ver-detalle';
  btnVer.textContent = 'Ver detalle';
  btnVer.setAttribute('aria-label', `Ver detalle del mensaje de ${contact.name}`);
  btnVer.addEventListener('click', (e) => {
    e.stopPropagation();
    openContactDetail(contact);
  });
  tdAccion.appendChild(btnVer);
  
  // Eventos de fila completa
  tr.addEventListener('click', () => openContactDetail(contact));
  tr.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openContactDetail(contact);
    }
  });
  
  tr.append(tdRemitente, tdAsunto, tdFecha, tdEstado, tdAccion);
  return tr;
}

/**
 * Renderiza la tabla completa de contactos
 * @param {Array<Object>} contacts - Array de contactos
 */
function renderContactsTable(contacts) {
  elements.contactsTbody.innerHTML = '';
  
  if (contacts.length === 0) {
    showState(elements.emptyState);
    return;
  }
  
  const fragment = document.createDocumentFragment();
  contacts.forEach(contact => {
    fragment.appendChild(renderContactRow(contact));
  });
  
  elements.contactsTbody.appendChild(fragment);
  showState(elements.tableContainer);
}

/**
 * Abre el modal con el detalle del contacto
 * @param {Object} contact - Objeto contacto
 */
function openContactDetail(contact) {
  selectedContactId = contact.id;
  renderContactDetail(contact);
  
  if (!contactModal) {
    contactModal = new bootstrap.Modal(elements.modal, {
      keyboard: true,
      focus: true
    });
  }
  
  contactModal.show();
  
  // Actualizar texto del botón según estado
  updateMarkReadButton(contact.status);
}

/**
 * Renderiza el detalle del contacto en el modal (usando solo textContent)
 * @param {Object} contact - Objeto contacto
 */
function renderContactDetail(contact) {
  elements.modalBody.innerHTML = '';
  
  const container = document.createElement('div');
  container.className = 'contact-detail';
  
  // Filas de datos
  const fields = [
    { label: 'Remitente', value: contact.name },
    { label: 'Email', value: contact.email },
    { label: 'Asunto', value: contact.subject },
    { label: 'Fecha', value: formatDate(contact.date) },
    { label: 'Estado', value: getEstadoText(contact.status) }
  ];
  
  fields.forEach(field => {
    const row = document.createElement('div');
    row.className = 'contact-detail__row';
    
    const label = document.createElement('span');
    label.className = 'contact-detail__label';
    label.textContent = field.label;
    
    const value = document.createElement('span');
    value.className = 'contact-detail__value';
    value.textContent = field.value;
    
    row.append(label, value);
    container.appendChild(row);
  });
  
  // Mensaje completo
  const mensajeRow = document.createElement('div');
  mensajeRow.className = 'contact-detail__row';
  mensajeRow.style.borderBottom = 'none';
  mensajeRow.style.paddingTop = '1rem';
  
  const mensajeLabel = document.createElement('span');
  mensajeLabel.className = 'contact-detail__label';
  mensajeLabel.textContent = 'Mensaje';
  
  const mensajeValue = document.createElement('div');
  mensajeValue.className = 'contact-detail__value contact-detail__mensaje';
  mensajeValue.textContent = contact.message;
  
  mensajeRow.append(mensajeLabel, mensajeValue);
  container.appendChild(mensajeRow);
  
  elements.modalBody.appendChild(container);
}

/**
 * Actualiza el botón "Marcar como leído" según el estado actual
 * @param {string} estado - Estado actual del contacto
 */
function updateMarkReadButton(estado) {
  if (estado === 'leido' || estado === 'archivado') {
    elements.btnMarkRead.disabled = true;
    elements.btnMarkRead.innerHTML = '<i class="bi bi-check-circle me-1" aria-hidden="true"></i>Ya leído';
    elements.btnMarkRead.classList.remove('btn-primary');
    elements.btnMarkRead.classList.add('btn-outline-secondary');
  } else {
    elements.btnMarkRead.disabled = false;
    elements.btnMarkRead.innerHTML = '<i class="bi bi-check-circle me-1" aria-hidden="true"></i>Marcar como leído';
    elements.btnMarkRead.classList.remove('btn-outline-secondary');
    elements.btnMarkRead.classList.add('btn-primary');
  }
}

/**
 * Marca un contacto como leído usando la API
 * @param {string} contactId - ID del contacto
 */
async function markContactAsRead(contactId) {
  try {
    const updatedContact = await updateContactStatus(contactId, 'leido');
    // Actualizar en currentContacts
    const index = currentContacts.findIndex(c => c.id === contactId);
    if (index !== -1) {
      currentContacts[index] = updatedContact;
      renderContactsTable(currentContacts);
    }
  } catch (error) {
    console.warn('No se pudo actualizar el estado:', error);
    if (error.status === 403) {
      // Si perdimos permisos, forzar logout
      handleLogout();
    }
  }
}

// ========================================
// Lógica de autenticación y carga
// ========================================

/**
 * Muestra la vista de login
 */
function showLoginView() {
  elements.loginSection.classList.remove('d-none');
  elements.contentSection.classList.add('d-none');
  elements.dashboard.classList.remove('d-none');
}

/**
 * Muestra la vista del dashboard (contenido principal)
 */
function showDashboardView() {
  elements.loginSection.classList.add('d-none');
  elements.contentSection.classList.remove('d-none');
  elements.dashboard.classList.remove('d-none');
}

/**
 * Maneja el login del administrador
 * @param {Event} e - Evento submit
 */
async function handleLogin(e) {
  e.preventDefault();
  const email = elements.loginEmail?.value?.trim();
  const password = elements.loginPassword?.value?.trim();
  
  if (!email || !password) {
    showLoginError('Por favor, introduce correo y contraseña');
    return;
  }
  if (!isValidEmail(email)) {
    showLoginError('Formato de correo electrónico inválido');
    elements.loginEmail.focus();
    return;
  }
  
  setLoginLoading(true);
  hideLoginError();
  
  try {
    const result = await signIn(email, password);
    setLoginLoading(false);
    
    if (result.success) {
      elements.loginForm.reset();
      showDashboardView();
      loadContacts();
      // authchange event actualizará navbar
    } else {
      showLoginError(result.error || 'Credenciales incorrectas. Inténtalo de nuevo.');
      elements.loginPassword.focus();
    }
  } catch (error) {
    setLoginLoading(false);
    showLoginError('Error de conexión. Inténtalo más tarde.');
  }
}

/**
 * Valida formato de email
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Muestra error en el login
 * @param {string} message - Mensaje de error
 */
function showLoginError(message) {
  elements.loginError.textContent = message;
  elements.loginError.classList.remove('d-none');
  elements.loginPassword.setAttribute('aria-invalid', 'true');
  elements.loginEmail?.setAttribute('aria-invalid', 'true');
}

/**
 * Oculta el error del login
 */
function hideLoginError() {
  elements.loginError.classList.add('d-none');
  elements.loginError.textContent = '';
  elements.loginPassword.removeAttribute('aria-invalid');
  elements.loginEmail?.removeAttribute('aria-invalid');
}

/**
 * Cambia estado de carga del botón login
 * @param {boolean} loading - Si está cargando
 */
function setLoginLoading(loading) {
  elements.btnLogin.disabled = loading;
  elements.btnLoginText.classList.toggle('d-none', loading);
  elements.btnLoginLoading.classList.toggle('d-none', !loading);
}

/**
 * Maneja el logout
 */
async function handleLogout() {
  await signOut();
  currentContacts = [];
  selectedContactId = null;
  elements.contactsTbody.innerHTML = '';
  showLoginView();
  elements.loginEmail?.focus();
}

/**
 * Carga los contactos desde la API (con soporte de simulación para pruebas)
 */
async function loadContacts() {
  showState(elements.loadingState);
  
  // Aplicar delay de simulación si está configurado
  if (window.__SIMULATE__?.delay > 0) {
    await new Promise(resolve => setTimeout(resolve, window.__SIMULATE__.delay));
  }
  
  try {
    let contacts;
    
    // Simulación para pruebas: empty o error
    if (window.__SIMULATE__?.empty) {
      contacts = [];
    } else if (window.__SIMULATE__?.error) {
      const error = new Error('Error de conexión simulado');
      error.status = 0;
      throw error;
    } else {
      contacts = await fetchContacts();
    }
    
    currentContacts = contacts;
    
    // Guardar en localStorage para simular persistencia de estado "leído"
    try {
      localStorage.setItem('admin_contacts', JSON.stringify(contacts));
    } catch (e) {
      // Ignorar errores de localStorage
    }
    
    renderContactsTable(contacts);
  } catch (error) {
    handleLoadError(error);
  }
}

/**
 * Maneja errores al cargar contactos
 * @param {Error} error - Error capturado
 */
function handleLoadError(error) {
  let message = 'No se pudieron cargar los mensajes. ';
  
  switch (error.status) {
    case 403:
      message += 'No tienes permisos de administrador.';
      // Forzar logout si la sesión expiró
      setTimeout(() => handleLogout(), 2000);
      break;
    case 404:
      message += 'No se encontró la fuente de datos.';
      break;
    case 0:
      message += 'Error de conexión. Verifica tu conexión a internet.';
      break;
    case 500:
    default:
      message += 'Error interno del servidor. Inténtalo más tarde.';
  }
  
  elements.errorMessage.textContent = message;
  showState(elements.errorState);
}

/**
 * Reintenta la carga de contactos
 */
function handleRetry() {
  loadContacts();
}

// ========================================
// Inicialización
// ========================================

/**
 * Inicializa el dashboard de administración
 */
async function initAdminDashboard() {
  // Verificar si estamos en la vista de admin (hash o query param)
  const isAdminRoute = window.location.hash === '#admin-dashboard' || 
                       window.location.search.includes('admin=dashboard');
  
  if (!isAdminRoute) {
    // Ocultar dashboard si no estamos en la ruta
    elements.dashboard.classList.add('d-none');
    return;
  }
  
  // Mostrar dashboard
  elements.dashboard.classList.remove('d-none');
  
  // checkAuth() ahora es async
  const auth = await checkAuth();
  const isAdmin = auth.authenticated && auth.role === 'admin';
  
  // Actualizar visibilidad del navbar
  updateNavVisibility(isAdmin);
  
  if (isAdmin) {
    showDashboardView();
    loadContacts();
  } else {
    showLoginView();
  }
  
  // Event listeners
  elements.loginForm.addEventListener('submit', handleLogin);
  elements.btnLogout.addEventListener('click', handleLogout);
  elements.btnRetry.addEventListener('click', handleRetry);
  elements.btnEmptyReload?.addEventListener('click', handleRetry);
  elements.btnMarkRead.addEventListener('click', async () => {
    if (selectedContactId) {
      await markContactAsRead(selectedContactId);
      // Actualizar modal si sigue abierto
      const contact = currentContacts.find(c => c.id === selectedContactId);
      if (contact) {
        updateMarkReadButton(contact.status);
        renderContactDetail(contact);
      }
    }
  });
  
  // Limpiar selectedContactId al cerrar modal
  elements.modal.addEventListener('hidden.bs.modal', () => {
    selectedContactId = null;
  });
  
  // Escuchar cambios de autenticación para actualizar navbar sin recarga
  window.addEventListener('authchange', (e) => {
    const { authenticated, role } = e.detail || {};
    const isAdmin = authenticated && role === 'admin';
    updateNavVisibility(isAdmin);
    
    // Si estamos en la vista de admin y ya no somos admin, volver a login
    if (!isAdmin && !elements.loginSection.classList.contains('d-none')) {
      // Ya estamos en login, no hacer nada
    } else if (!isAdmin && elements.contentSection.classList.contains('d-none') === false) {
      // Estábamos en dashboard pero perdimos permisos
      handleLogout();
    } else if (isAdmin && elements.loginSection.classList.contains('d-none') === false) {
      // Acabamos de hacer login como admin
      showDashboardView();
      loadContacts();
    }
  });
  
  // Manejar hash change para navegación
  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#admin-dashboard') {
      initAdminDashboard();
    } else {
      elements.dashboard.classList.add('d-none');
    }
  });
}

// Iniciar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initAdminDashboard);

// Exportar para pruebas si necesario
export { initAdminDashboard, loadContacts, renderContactsTable, openContactDetail, updateNavVisibility };