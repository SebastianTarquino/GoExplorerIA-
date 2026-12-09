// Servidor SOLO para desarrollo local. En Vercel no se usa.
import 'dotenv/config';

const { default: app } = await import('./app.js');
const { config } = await import('./config/env.js');

app.listen(config.port, () => {
  console.log(`[GoExplorerIA] API local en http://localhost:${config.port}/api/health`);
});
