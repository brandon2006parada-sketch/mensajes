const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const publicDir = path.join(__dirname, 'public');
const messagesFile = path.join(__dirname, 'data', 'messages.json');

function ensureMessagesFile() {
  const dataDir = path.dirname(messagesFile);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(messagesFile)) {
    fs.writeFileSync(messagesFile, '[]', 'utf8');
  }
}

function readMessages() {
  ensureMessagesFile();
  const raw = fs.readFileSync(messagesFile, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (error) {
    return [];
  }
}

function saveMessages(messages) {
  fs.writeFileSync(messagesFile, JSON.stringify(messages, null, 2), 'utf8');
}

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload, 'utf8')
  });
  res.end(payload);
}

function sendFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Archivo no encontrado');
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

function getContentType(url) {
  if (url.endsWith('.css')) return 'text/css; charset=utf-8';
  if (url.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if (url.endsWith('.html')) return 'text/html; charset=utf-8';
  return 'application/octet-stream';
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    return sendFile(res, path.join(publicDir, 'index.html'), 'text/html; charset=utf-8');
  }

  if (req.method === 'GET' && url.pathname === '/messages') {
    const messages = readMessages();
    return sendJson(res, 200, messages);
  }

  if (req.method === 'POST' && url.pathname === '/messages') {
    try {
      const rawBody = await readRequestBody(req);
      const body = JSON.parse(rawBody || '{}');
      const sender = String(body.sender || '').trim();
      const text = String(body.text || '').trim();

      if (!sender || !text) {
        return sendJson(res, 400, { error: 'El nombre y el mensaje son obligatorios.' });
      }

      const messages = readMessages();
      const message = {
        id: Date.now(),
        sender,
        text,
        createdAt: new Date().toISOString()
      };
      messages.push(message);
      saveMessages(messages);
      return sendJson(res, 201, message);
    } catch (error) {
      return sendJson(res, 500, { error: 'Error al guardar el mensaje.' });
    }
  }

  if (req.method === 'GET') {
    const filePath = path.join(publicDir, url.pathname);
    if (filePath.startsWith(publicDir) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return sendFile(res, filePath, getContentType(filePath));
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Ruta no encontrada');
});

server.listen(PORT, () => {
  console.log(`Servidor iniciado en http://localhost:${PORT}`);
});
