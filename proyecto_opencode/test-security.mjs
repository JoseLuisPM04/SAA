// Security QA Tests - Node.js version with mocks
import { TextEncoder, TextDecoder } from 'util';

// Polyfill globals
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
global.fetch = async (url) => {
  if (url.includes('/data/users.json')) {
    return {
      ok: true,
      json: async () => [
        { id: '1', email: 'admin@colegiosanejemplo.edu', password: 'admin123', role: 'admin' },
        { id: '2', email: 'user@ejemplo.com', password: 'user123', role: 'user' }
      ]
    };
  }
  if (url.includes('/data/contacts.json')) {
    return {
      ok: true,
      json: async () => [
        { id: '1', name: 'María González', email: 'maria@test.com', subject: 'Test', message: 'Test message', date: '2026-11-15T09:30:00.000Z', status: 'nuevo' }
      ]
    };
  }
  return { ok: false, status: 404 };
};

// Mock localStorage
const localStorageMock = {
  store: {},
  getItem(key) { return this.store[key] || null; },
  setItem(key, value) { this.store[key] = value; },
  removeItem(key) { delete this.store[key]; },
  clear() { this.store = {}; }
};
global.localStorage = localStorageMock;

// Mock window for CustomEvent
global.window = {
  dispatchEvent: (event) => { /* console.log('Event:', event.type, event.detail); */ },
  CustomEvent: class CustomEvent {
    constructor(type, options) {
      this.type = type;
      this.detail = options?.detail;
    }
  }
};

// Mock bootstrap (not needed for logic tests)
global.bootstrap = {
  Toast: class { constructor() {} show() {} },
  Modal: class { constructor() {} show() {} hide() {} }
};

// Now import the modules
import { login, logout, checkAuth } from './scripts/auth.js';
import { fetchContacts, updateContactStatus, createContact } from './scripts/api.js';

const results = [];
function log(test, pass, details = '') {
  results.push({ test, pass, details });
  console.log(`${pass ? '✅ PASS' : '❌ FAIL'}: ${test} - ${details}`);
}

async function runTests() {
  // Clear localStorage first
  localStorageMock.clear();

  // Test 1: checkAuth without session
  const auth0 = checkAuth();
  log('checkAuth sin sesión', 
    auth0.authenticated === false && auth0.role === null && auth0.userId === null,
    JSON.stringify(auth0));

  // Test 2: Login as admin
  const adminLogin = await login('admin@colegiosanejemplo.edu', 'admin123');
  const authAfterAdminLogin = checkAuth();
  log('Login admin exitoso', adminLogin === true && authAfterAdminLogin.role === 'admin',
    `login=${adminLogin}, auth=${JSON.stringify(authAfterAdminLogin)}`);

  // Test 3: fetchContacts as admin
  try {
    const contacts = await fetchContacts();
    log('fetchContacts como admin', Array.isArray(contacts) && contacts.length > 0,
      `count=${contacts.length}`);
  } catch (e) {
    log('fetchContacts como admin', false, `Error: ${e.message}, status=${e.status}`);
  }

  // Test 4: Logout
  logout();
  const authAfterLogout = checkAuth();
  log('Logout admin', 
    authAfterLogout.authenticated === false && authAfterLogout.role === null && authAfterLogout.userId === null,
    JSON.stringify(authAfterLogout));

  // Test 5: Login as user
  const userLogin = await login('user@ejemplo.com', 'user123');
  const authAfterUserLogin = checkAuth();
  log('Login user exitoso', userLogin === true && authAfterUserLogin.role === 'user',
    `login=${userLogin}, auth=${JSON.stringify(authAfterUserLogin)}`);

  // Test 6: fetchContacts as user (should fail with 403)
  try {
    const contacts = await fetchContacts();
    log('fetchContacts como user (debe fallar 403)', false, `Debería haber fallado pero retornó ${contacts.length} contactos`);
  } catch (e) {
    log('fetchContacts como user (debe fallar 403)', e.status === 403,
      `status=${e.status}, message=${e.message}`);
  }

  // Test 7: updateContactStatus as user (should fail with 403)
  try {
    await updateContactStatus('1', 'leido');
    log('updateContactStatus como user (debe fallar 403)', false, 'Debería haber fallado');
  } catch (e) {
    log('updateContactStatus como user (debe fallar 403)', e.status === 403,
      `status=${e.status}, message=${e.message}`);
  }

  // Test 8: Logout user
  logout();
  const authAfterUserLogout = checkAuth();
  log('Logout user', 
    authAfterUserLogout.authenticated === false && authAfterUserLogout.role === null && authAfterUserLogout.userId === null,
    JSON.stringify(authAfterUserLogout));

  // Test 9: fetchContacts sin sesión (should fail with 403)
  try {
    const contacts = await fetchContacts();
    log('fetchContacts sin sesión (debe fallar 403)', false, `Debería haber fallado pero retornó ${contacts.length} contactos`);
  } catch (e) {
    log('fetchContacts sin sesión (debe fallar 403)', e.status === 403,
      `status=${e.status}, message=${e.message}`);
  }

  // Test 10: createContact (public, no auth required)
  try {
    const newContact = await createContact({
      name: 'Test User',
      email: 'test@test.com',
      subject: 'Test Subject',
      message: 'Test message content'
    });
    log('createContact público (sin auth)', newContact.id && newContact.status === 'nuevo',
      `id=${newContact.id}, status=${newContact.status}`);
  } catch (e) {
    log('createContact público (sin auth)', false, `Error: ${e.message}, status=${e.status}`);
  }

  // Test 11: createContact with XSS payload
  try {
    const xssContact = await createContact({
      name: '<script>alert("xss")</script>',
      email: 'xss@test.com',
      subject: '<img src=x onerror=alert(1)>',
      message: '<svg onload=alert(1)>'
    });
    log('createContact con payload XSS', xssContact.name === '<script>alert("xss")</script>',
      `name stored as: ${xssContact.name}`);
  } catch (e) {
    log('createContact con payload XSS', false, `Error: ${e.message}`);
  }

  // Test 12: Login with wrong password
  localStorageMock.clear();
  const wrongLogin = await login('admin@colegiosanejemplo.edu', 'wrongpassword');
  log('Login con contraseña incorrecta', wrongLogin === false,
    `login=${wrongLogin}`);

  // Test 13: Login with non-existent email
  const nonexistLogin = await login('nonexist@test.com', 'anypassword');
  log('Login con email inexistente', nonexistLogin === false,
    `login=${nonexistLogin}`);

  // Test 14: createContact validation - missing name
  try {
    await createContact({ email: 'test@test.com', subject: 'Test', message: 'Test' });
    log('createContact sin nombre (debe fallar 400)', false, 'Debería haber fallado');
  } catch (e) {
    log('createContact sin nombre (debe fallar 400)', e.status === 400,
      `status=${e.status}, message=${e.message}`);
  }

  // Test 15: createContact validation - invalid email
  try {
    await createContact({ name: 'Test', email: 'invalid-email', subject: 'Test', message: 'Test' });
    log('createContact email inválido (debe fallar 400)', false, 'Debería haber fallado');
  } catch (e) {
    log('createContact email inválido (debe fallar 400)', e.status === 400,
      `status=${e.status}, message=${e.message}`);
  }

  // Test 16: createContact validation - missing message
  try {
    await createContact({ name: 'Test', email: 'test@test.com', subject: 'Test' });
    log('createContact sin mensaje (debe fallar 400)', false, 'Debería haber fallado');
  } catch (e) {
    log('createContact sin mensaje (debe fallar 400)', e.status === 400,
      `status=${e.status}, message=${e.message}`);
  }

  // Test 17: updateContactStatus with invalid status
  localStorageMock.clear();
  await login('admin@colegiosanejemplo.edu', 'admin123');
  try {
    await updateContactStatus('1', 'invalid-status');
    log('updateContactStatus estado inválido (debe fallar 400)', false, 'Debería haber fallado');
  } catch (e) {
    log('updateContactStatus estado inválido (debe fallar 400)', e.status === 400,
      `status=${e.status}, message=${e.message}`);
  }

  // Test 18: updateContactStatus non-existent contact
  try {
    await updateContactStatus('non-existent-id', 'leido');
    log('updateContactStatus contacto inexistente (debe fallar 404)', false, 'Debería haber fallado');
  } catch (e) {
    log('updateContactStatus contacto inexistente (debe fallar 404)', e.status === 404,
      `status=${e.status}, message=${e.message}`);
  }

  // Summary
  const passed = results.filter(r => r.pass).length;
  const failed = results.filter(r => !r.pass).length;
  console.log(`\n=== RESUMEN: ${passed} PASS, ${failed} FAIL ===`);
  
  if (failed > 0) {
    console.log('\nFALLOS:');
    results.filter(r => !r.pass).forEach(r => console.log(`  - ${r.test}: ${r.details}`));
  }
  
  // Store for report
  global.__TEST_RESULTS__ = results;
}

runTests().catch(console.error);