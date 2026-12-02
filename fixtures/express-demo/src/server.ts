import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 4100);
const host = '127.0.0.1';
const server = createApp().listen(port, host, () => {
  console.log(`devatlas-express-demo listening at http://${host}:${port}`);
});

function shutdown(): void {
  server.close(() => process.exit(0));
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
