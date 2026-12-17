/**
 * Formulario de contacto público - Colegio San Ejemplo
 * Maneja el envío de mensajes desde el formulario público.
 * 
 * @module contact-form
 */

import { createContact } from './api.js';

// ========================================
// Elementos del DOM
// ========================================
const form = document.getElementById('public-contact-form');
const btnSubmit = form?.querySelector('button[type="submit"]');
const btnText = btnSubmit?.querySelector('.btn-text');
const btnLoading = btnSubmit?.querySelector('.btn-loading');

/**
 * Muestra un toast usando los elementos predefinidos en index.html
 * @param {string} message - Mensaje a mostrar
 * @param {'success'|'error'} type - Tipo de toast
 */
function showToast(message, type = 'success') {
  const toastEl = document.getElementById(type === 'success' ? 'toast-success' : 'toast-error');
  const bodyEl = document.getElementById(type === 'success' ? 'toast-success-body' : 'toast-error-body');
  if (toastEl && bodyEl) {
    bodyEl.textContent = message;
    const toast = new bootstrap.Toast(toastEl, { delay: 3000 });
    toast.show();
  }
}

/**
 * Valida el formulario
 * @param {HTMLFormElement} formEl - Formulario a validar
 * @returns {Object|null} Datos válidos o null si hay errores
 */
function validateForm(formEl) {
  const name = formEl.name?.value?.trim();
  const email = formEl.email?.value?.trim();
  const subject = formEl.subject?.value?.trim();
  const message = formEl.message?.value?.trim();
  
  // Limpiar errores previos
  formEl.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
  formEl.querySelectorAll('.invalid-feedback').forEach(el => el.remove());
  
  const errors = [];
  
  if (!name) {
    errors.push({ field: 'name', message: 'El nombre es obligatorio' });
  } else if (name.length > 100) {
    errors.push({ field: 'name', message: 'El nombre no puede exceder 100 caracteres' });
  }
  
  if (!email) {
    errors.push({ field: 'email', message: 'El correo electrónico es obligatorio' });
  } else if (!isValidEmail(email)) {
    errors.push({ field: 'email', message: 'Formato de correo electrónico inválido' });
  } else if (email.length > 254) {
    errors.push({ field: 'email', message: 'El correo electrónico no puede exceder 254 caracteres' });
  }
  
  if (!subject) {
    errors.push({ field: 'subject', message: 'El asunto es obligatorio' });
  } else if (subject.length > 200) {
    errors.push({ field: 'subject', message: 'El asunto no puede exceder 200 caracteres' });
  }
  
  if (!message) {
    errors.push({ field: 'message', message: 'El mensaje es obligatorio' });
  } else if (message.length > 5000) {
    errors.push({ field: 'message', message: 'El mensaje no puede exceder 5000 caracteres' });
  }
  
  // Mostrar errores en el formulario
  if (errors.length > 0) {
    errors.forEach(error => {
      const field = formEl.querySelector(`[name="${error.field}"]`);
      if (field) {
        field.classList.add('is-invalid');
        const feedback = document.createElement('div');
        feedback.className = 'invalid-feedback';
        feedback.textContent = error.message;
        field.parentNode.appendChild(feedback);
      }
    });
    // Focus en el primer campo con error
    const firstErrorField = formEl.querySelector('.is-invalid');
    if (firstErrorField) firstErrorField.focus();
    return null;
  }
  
  return { name, email, subject, message };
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
 * Cambia estado de carga del botón
 * @param {boolean} loading
 */
function setLoading(loading) {
  if (!btnSubmit) return;
  
  btnSubmit.disabled = loading;
  if (btnText) btnText.classList.toggle('d-none', loading);
  if (btnLoading) btnLoading.classList.toggle('d-none', !loading);
}

/**
 * Maneja el envío del formulario
 * @param {Event} e - Evento submit
 */
async function handleSubmit(e) {
  e.preventDefault();
  
  const formData = validateForm(form);
  if (!formData) return;
  
  setLoading(true);
  
  try {
    // Añadir fecha y estado inicial
    const contactData = {
      ...formData,
      date: new Date().toISOString(),
      status: 'nuevo'
    };
    
    await createContact(contactData);
    
    // Éxito
    showToast('¡Mensaje enviado correctamente! Nos pondremos en contacto contigo pronto.', 'success');
    form.reset();
    
    // Limpiar clases de validación Bootstrap
    form.querySelectorAll('.is-valid').forEach(el => el.classList.remove('is-valid'));
    
  } catch (error) {
    console.error('Error al enviar formulario:', error);
    
    let message = 'No se pudo enviar el mensaje. ';
    if (error.status === 400) {
      message += error.message || 'Por favor, revisa los datos e inténtalo de nuevo.';
    } else if (error.status === 500) {
      message += 'Error interno. Inténtalo más tarde.';
    } else {
      message += 'Error de conexión. Verifica tu conexión a internet.';
    }
    
    showToast(message, 'error');
  } finally {
    setLoading(false);
  }
}

/**
 * Inicializa el formulario de contacto
 */
function initContactForm() {
  if (!form) {
    console.warn('Formulario #public-contact-form no encontrado');
    return;
  }
  
  form.addEventListener('submit', handleSubmit);
  
  // Validación en tiempo real al perder foco
  form.querySelectorAll('input, textarea').forEach(field => {
    field.addEventListener('blur', () => {
      if (field.checkValidity()) {
        field.classList.remove('is-invalid');
        field.classList.add('is-valid');
        const feedback = field.parentNode.querySelector('.invalid-feedback');
        if (feedback) feedback.remove();
      }
    });
  });
  
  console.log('Formulario de contacto público inicializado');
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', initContactForm);

export { initContactForm, validateForm, handleSubmit };