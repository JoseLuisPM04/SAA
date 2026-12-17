// server.js - Servidor dev que inyecta .env en index.html
import 'dotenv/config';
import { createServer } from 'http';
import { readFileSync, existsSync } from 'fs';
import { resolve, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = resolve(fileURLToPath(import.meta.url), '..');
const PORT = 3000;

// MIME types
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject'
};

// Leer e inyectar index.html con variables de .env
function getInjectedHtml() {
  let html = readFileSync(resolve(__dirname, 'index.html'), 'utf-8');
  
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('❌ Faltan SUPABASE_URL o SUPABASE_ANON_KEY en .env');
    process.exit(1);
  }
  
  // Reemplazar placeholder por valores reales del .env (multi-line con regex)
  const placeholderRegex = /window\.__SUPABASE_CONFIG__\s*=\s*\{[\s\S]*?url:\s*['"]https:\/\/TU_PROJECT\.supabase\.co['"][\s\S]*?anonKey:\s*['"]TU_ANON_KEY_AQUI['"][\s\S]*?\}/;
  const injected = `window.__SUPABASE_CONFIG__ = { url: '${supabaseUrl}', anonKey: '${supabaseAnonKey}' }`;
  
  if (!placeholderRegex.test(html)) {
    console.warn('⚠️ Placeholder no encontrado en index.html, inyección puede fallar');
  }
  
  html = html.replace(placeholderRegex, injected);
  
  return html;
}

const htmlContent = getInjectedHtml();

const server = createServer((req, res) => {
  // Normalizar URL
  let url = req.url;
  if (url === '/') url = '/index.html';
  
  // Remover query string para archivos estáticos
  const urlPath = url.split('?')[0];
  const filePath = resolve(__dirname, urlPath.slice(1));
  
  // Seguridad: no permitir directory traversal
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }
  
  // Servir index.html inyectado
  if (urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': mimeTypes['.html'] });
    return res.end(htmlContent);
  }
  
  // Servir archivos estáticos
  if (existsSync(filePath)) {
    const ext = extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    return res.end(readFileSync(filePath));
  }
  
  // 404
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log(`🚀 Servidor dev corriendo en http://localhost:${PORT}`);
  console.log(`📦 Supabase URL: ${process.env.SUPABASE_URL}`);
  console.log(`🔑 Supabase Anon Key: ${process.env.SUPABASE_ANON_KEY?.slice(0, 20)}...`);
  console.log(`\n📝 Para recargar cambios en .env: Ctrl+C y vuelve a ejecutar npm run dev`);
});