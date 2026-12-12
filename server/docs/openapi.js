/**
 * Especificación OpenAPI 3.0.3 real de la API de GoExplorerIA.
 */
export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'GoExplorerIA API',
    version: '0.1.0',
    description:
      'API serverless de GoExplorerIA (Planea tu viaje): análisis multimodal con Gemini, RAG en PostgreSQL, geolocalización (OSM/OpenRouteService), orquestador de agentes y chat contextual.',
  },
  servers: [
    { url: '/api', description: 'Servidor actual (local o producción Vercel)' },
  ],
  components: {
    securitySchemes: {
      SessionHeader: {
        type: 'apiKey',
        in: 'header',
        name: 'X-Session-Id',
        description: 'UUID v4 de la sesión del usuario (generado automáticamente por el frontend).',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string' },
              details: { type: 'array', items: { type: 'object' } },
            },
          },
        },
      },
    },
  },
  tags: [
    { name: 'Sistema', description: 'Estado de salud e integraciones' },
    { name: 'Casos de Viaje', description: 'Creación, análisis multimodal y orquestación de 3 agentes' },
    { name: 'Itinerarios', description: 'Confirmación y guardado definitivo en PostgreSQL' },
    { name: 'Chat IA', description: 'Asistente conversacional ExploraBot con memoria y RAG' },
    { name: 'Documentos RAG', description: 'Ingesta PDF/TXT/CSV y búsqueda semántica/léxica' },
    { name: 'Geolocalización', description: 'Nominatim, Overpass, OpenRouteService y Haversine' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Verifica estado del servidor, Gemini API y conexión a PostgreSQL',
        responses: {
          200: { description: 'Estado operativo e integraciones configuradas' },
        },
      },
    },
    '/cases': {
      get: {
        tags: ['Casos de Viaje'],
        summary: 'Lista las experiencias de viaje de la sesión actual',
        security: [{ SessionHeader: [] }],
        responses: {
          200: { description: 'Listado de casos del usuario' },
          400: { description: 'Falta X-Session-Id o UUID inválido' },
        },
      },
      post: {
        tags: ['Casos de Viaje'],
        summary: 'Crea un caso de viaje y ejecuta el orquestador (Analista → Investigador → Planificador)',
        security: [{ SessionHeader: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['queryText'],
                properties: {
                  queryText: { type: 'string', minLength: 8, example: 'Quiero un destino tranquilo y económico de montaña para el fin de semana' },
                  budgetCop: { type: 'integer', example: 350000 },
                  durationDays: { type: 'integer', example: 2 },
                  preferences: { type: 'string', example: '["Naturaleza","Fotografía"]' },
                  originLabel: { type: 'string', example: 'Bogotá' },
                  originLat: { type: 'number', example: 4.711 },
                  originLon: { type: 'number', example: -74.072 },
                  image: { type: 'string', format: 'binary', description: 'Imagen opcional JPG/PNG/WebP (máx. 4 MB)' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Caso procesado y persistido en PostgreSQL' },
          400: { description: 'Datos o imagen inválidos' },
          502: { description: 'Error de comunicación con Gemini API' },
        },
      },
    },
    '/cases/{id}': {
      get: {
        tags: ['Casos de Viaje'],
        summary: 'Obtiene el detalle completo de un caso (análisis, recomendaciones, itinerario, chat y trazabilidad)',
        security: [{ SessionHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          200: { description: 'Detalle completo del caso' },
          403: { description: 'El caso pertenece a otra sesión' },
          404: { description: 'Caso no encontrado' },
        },
      },
      delete: {
        tags: ['Casos de Viaje'],
        summary: 'Elimina un caso de viaje de la sesión actual',
        security: [{ SessionHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          200: { description: 'Caso eliminado' },
          403: { description: 'No autorizado' },
        },
      },
    },
    '/cases/{id}/analyze': {
      post: {
        tags: ['Casos de Viaje'],
        summary: 'Reanaliza un caso tras responder aclaraciones del usuario',
        security: [{ SessionHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  clarificationText: { type: 'string', example: 'Viajo desde Bogotá y prefiero clima frío' },
                  budgetCop: { type: 'integer', example: 400000 },
                  durationDays: { type: 'integer', example: 2 },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Caso reanalizado' } },
      },
    },
    '/itineraries/{id}/confirm': {
      post: {
        tags: ['Itinerarios'],
        summary: 'Herramienta save_itinerary: confirma y guarda definitivamente un itinerario borrador',
        security: [{ SessionHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['confirmationToken'],
                properties: {
                  confirmationToken: { type: 'string', format: 'uuid' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Itinerario confirmado con estado SAVED' },
          409: { description: 'Token de confirmación faltante o inválido' },
        },
      },
    },
    '/chat/{caseId}': {
      post: {
        tags: ['Chat IA'],
        summary: 'Envía un mensaje al asistente ExploraBot con memoria persistente y RAG',
        security: [{ SessionHeader: [] }],
        parameters: [{ name: 'caseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['message'],
                properties: {
                  message: { type: 'string', example: '¿Cuál es el destino más económico?' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Mensaje del usuario y respuesta del asistente guardados' } },
      },
    },
    '/documents': {
      get: {
        tags: ['Documentos RAG'],
        summary: 'Lista los documentos indexados en PostgreSQL',
        security: [{ SessionHeader: [] }],
        responses: { 200: { description: 'Listado de documentos' } },
      },
      post: {
        tags: ['Documentos RAG'],
        summary: 'Sube e indexa un documento PDF, TXT o CSV (máx. 4 MB)',
        security: [{ SessionHeader: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: {
                  category: { type: 'string', example: 'destinations' },
                  file: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Documento extraído e indexado en fragmentos' } },
      },
    },
    '/documents/search': {
      post: {
        tags: ['Documentos RAG'],
        summary: 'Herramienta knowledge_search: recupera fragmentos relevantes por texto español y trigramas',
        security: [{ SessionHeader: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['query'],
                properties: {
                  query: { type: 'string', example: 'Villa de Leyva Pozos Azules' },
                  limit: { type: 'integer', default: 5, minimum: 1, maximum: 8 },
                  category: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Fragmentos ordenados por relevancia' } },
      },
    },
    '/documents/{id}': {
      delete: {
        tags: ['Documentos RAG'],
        summary: 'Elimina un documento cargado por la sesión actual',
        security: [{ SessionHeader: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Documento eliminado' }, 403: { description: 'No autorizado' } },
      },
    },
    '/geo/query': {
      post: {
        tags: ['Geolocalización'],
        summary: 'Herramienta geo_query: geocodificación, inversa, POIs (Overpass) y rutas (ORS / Haversine)',
        security: [{ SessionHeader: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['action'],
                properties: {
                  action: { type: 'string', enum: ['geocode', 'reverse', 'pois', 'route'] },
                  query: { type: 'string', example: 'Villa de Leyva, Boyacá, Colombia' },
                  lat: { type: 'number' },
                  lon: { type: 'number' },
                  originLat: { type: 'number' },
                  originLon: { type: 'number' },
                  destLat: { type: 'number' },
                  destLon: { type: 'number' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Resultado geográfico verificable' } },
      },
    },
  },
};
