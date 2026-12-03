import net from 'node:net';

export async function findAvailableLoopbackPort(startPort = 5173, attempts = 20) {
  for (let offset = 0; offset < attempts; offset += 1) {
    const port = startPort + offset;
    const available = await new Promise((resolve) => {
      const server = net.createServer();
      server.once('error', () => resolve(false));
      server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
    });
    if (available) return port;
  }
  throw new Error(`No available loopback port in ${startPort}-${startPort + attempts - 1}`);
}
