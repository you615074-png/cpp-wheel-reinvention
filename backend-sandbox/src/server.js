import express from 'express';
import { WebSocketServer } from 'ws';
import http from 'http';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

import { runCppCode } from './dockerManager.js';

// ... (imports)

wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.on('message', async (message) => {
    console.log('Received:', message.toString());

    try {
      const data = JSON.parse(message);
      if (data.type === 'run') {
        ws.send(JSON.stringify({ type: 'status', payload: 'Compiling...' }));
        const output = await runCppCode(data.payload.code, data.payload.checkMemory);
        ws.send(JSON.stringify({ type: 'stdout', payload: output }));
      }
    } catch (e) {
      console.error('Server execution error:', e);
      ws.send(JSON.stringify({ type: 'error', payload: 'Execution Failed: ' + e.message }));
    }
  });
  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', stack: 'Node.js + Docker' });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
