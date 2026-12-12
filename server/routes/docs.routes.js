import { Router } from 'express';
import { openApiSpec } from '../docs/openapi.js';

const router = Router();

router.get('/openapi.json', (req, res) => {
  res.json(openApiSpec);
});

router.get('/', (req, res) => {
  // Permitimos los recursos oficiales de Swagger UI desde unpkg solo en esta ruta de documentación
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com; style-src 'self' 'unsafe-inline' https://unpkg.com; img-src 'self' data: https://unpkg.com;",
  );
  res.type('html').send(`<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>GoExplorerIA — Documentación API (Swagger)</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
    <style>
      body { margin: 0; background: #F7F8F5; }
      .swagger-ui .topbar { background-color: #173D32; }
    </style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: '/api/docs/openapi.json',
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [SwaggerUIBundle.presets.apis]
      });
    </script>
  </body>
</html>`);
});

export default router;
