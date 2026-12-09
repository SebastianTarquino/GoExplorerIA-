# GoExplorerIA - Planea tu viaje

Aplicación web inteligente multimodal para turismo y planificación de experiencias, desarrollada con **React + Vite**, **Node.js (Express serverless en Vercel)**, **PostgreSQL (Supabase) + Prisma ORM**, **Gemini API**, **RAG en PostgreSQL**, **OpenStreetMap / OpenRouteService** y un sistema de **agentes especializados coordinados por un orquestador central**.

> **Nota de alcance:** GoExplorerIA es una plataforma informativa y de apoyo a la decisión. No implementa pagos ni reservas comerciales. Los presupuestos son estimaciones referenciales y las distancias distinguen explícitamente entre rutas calculadas por OpenRouteService, distancias en línea recta (Haversine) y disponibilidad pendiente.

---

## Tabla de contenidos
1. [Problema que resuelve](#problema-que-resuelve)
2. [Objetivos](#objetivos)
3. [Caso de estudio](#caso-de-estudio)
4. [Arquitectura](#arquitectura)
5. [Tecnologías utilizadas](#tecnologías-utilizadas)
6. [Modelo de inteligencia artificial](#modelo-de-inteligencia-artificial)
7. [Agentes especializados y orquestador](#agentes-especializados-y-orquestador)
8. [Herramientas implementadas](#herramientas-implementadas)
9. [Sistema RAG](#sistema-rag)
10. [Integración geográfica](#integración-geográfica)
11. [Modelo de datos (PostgreSQL + Prisma + DBeaver)](#modelo-de-datos-postgresql--prisma--dbeaver)
12. [Instalación y ejecución local](#instalación-y-ejecución-local)
13. [Despliegue en Vercel y GitHub](#despliegue-en-vercel-y-github)
14. [Pruebas realizadas y resultados](#pruebas-realizadas-y-resultados)
15. [Enlaces del proyecto](#enlaces-del-proyecto)

---

## Problema que resuelve

Quienes planean un viaje suelen consultar información dispersa en múltiples sitios sin un criterio unificado que cruce su **ubicación de origen**, **presupuesto**, **tiempo disponible**, **preferencias**, **referencias visuales** y **guías locales confiables**. Además, los asistentes genéricos suelen inventar distancias, costos o lugares cuando no cuentan con herramientas externas ni persistencia real.

GoExplorerIA resuelve este problema integrando análisis multimodal, recuperación documental propia (RAG), verificación geográfica real, orquestación de agentes y persistencia relacional auditable en PostgreSQL.

---

## Objetivos

### Objetivo general
Desarrollar una plataforma web funcional y escalable que utilice inteligencia artificial multimodal, recuperación RAG, geolocalización y agentes autónomos para analizar las necesidades de los viajeros y recomendar destinos, actividades e itinerarios personalizados con trazabilidad verificable.

### Objetivos específicos
- Analizar solicitudes multimodales (texto e imagen) devolviendo estructuras JSON validadas y detectando información insuficiente, contradicciones o consultas fuera de dominio.
- Implementar un sistema RAG sobre documentos propios (PDF, TXT y CSV) indexados en PostgreSQL sin depender del almacenamiento efímero de Vercel.
- Integrar servicios geográficos reales (OpenStreetMap Nominatim, Overpass API y OpenRouteService) con caché persistente en base de datos y mapas interactivos en Leaflet.
- Coordinar tres agentes especializados (Analista, Investigador y Planificador) y un agente conversacional mediante un orquestador central con registro de ejecuciones.
- Garantizar persistencia relacional completa en PostgreSQL (administrable desde DBeaver) y memoria conversacional por cada caso de viaje.

---

## Caso de estudio

**Caso 2. Turismo y planificación de experiencias.**  
La aplicación considera ubicación del usuario (con autorización explícita del navegador o ciudad ingresada), presupuesto en COP, duración en días, preferencias turísticas, documentos propios de destinos colombianos y fotografías adjuntas.

---

## Arquitectura

```mermaid
flowchart LR
  U["Usuario (Navegador)"] --> FE["Frontend React + Vite + Leaflet"]
  FE -->|"HTTPS /api/* (X-Session-Id)"| API["Vercel Serverless: api/index.js (Express)"]
  API --> ORQ["Orquestador Central"]
  ORQ --> A1["Agente 1: Analista"]
  ORQ --> A2["Agente 2: Investigador"]
  ORQ --> A3["Agente 3: Planificador"]
  ORQ --> A4["Agente Conversacional"]
  A1 --> GEM["Gemini API"]
  A2 --> T1["knowledge_search (RAG)"]
  A2 --> T2["geo_query (OSM / ORS)"]
  A3 --> GEM
  T1 --> PG[("PostgreSQL Supabase - Prisma")]
  T2 --> PG
  API --> T3["save_itinerary (confirmación)"]
  T3 --> PG
  DBV["DBeaver"] -.->|"Inspección y SQL"| PG
```

### Estructura del repositorio

```text
GoExplorerIA/
├── api/index.js                # Único punto de entrada serverless en Vercel
├── server/                     # Lógica backend (no expuesta como rutas sueltas en Vercel)
│   ├── agents/                 # analyst, researcher, planner, chat
│   ├── orchestrator/           # orchestrator.js
│   ├── tools/                  # knowledgeSearch, geoQuery, saveItinerary
│   ├── services/               # gemini, rag, trace, cases, geo/{cache,nominatim,overpass,ors}
│   ├── controllers/            # cases, chat, documents, geo, health, itineraries
│   ├── routes/                 # Enrutamiento modular bajo /api
│   ├── schemas/                # Validación Zod y responseSchema de Gemini
│   ├── middleware/             # session (HMAC), rateLimit (PostgreSQL), upload (magic bytes), errorHandler
│   ├── lib/                    # prisma.js (singleton serverless)
│   └── utils/                  # AppError, asyncHandler, chunker, textExtract, haversine
├── frontend/                   # React 19 + Vite + Tailwind CSS + React Router + Leaflet
├── prisma/                     # schema.prisma, migrations/ y seed.js
├── documents/                  # Corpus turístico propio (destinations, guides, datasets)
├── scripts/                    # ingest-documents.js y dbeaver_verification.sql
├── tests/                      # 6 suites Vitest + Supertest (25 pruebas)
├── vercel.json                 # Configuración de build, funciones serverless y rewrites
└── .env.example                # Plantilla de variables de entorno sin secretos
```

---

## Tecnologías utilizadas

- **Frontend:** React 19, Vite 6, Tailwind CSS 4, React Router 7, Axios, Leaflet / React-Leaflet.
- **Backend:** Node.js 20, Express 4 (adaptado a funciones serverless sin `listen()` en producción), Helmet, CORS, Multer en memoria, Zod, `pdf-parse`, `papaparse`.
- **Base de datos y ORM:** PostgreSQL en la nube (Supabase), Prisma ORM 6.5, administración mediante DBeaver.
- **Inteligencia artificial:** Google Gemini API (`@google/genai`).
- **Geolocalización y mapas:** OpenStreetMap (Nominatim + Overpass API) y OpenRouteService (Directions v2 + Pelias).
- **Pruebas:** Vitest + Supertest.

---

## Modelo de inteligencia artificial

- **Modelo configurado:** `gemini-3.5-flash-lite` (configurable mediante `GEMINI_MODEL`).
- **Capacidades usadas:** análisis multimodal (texto + imágenes JPG/PNG/WebP), generación de JSON estricto mediante `responseMimeType: "application/json"` y `responseSchema` (validado posteriormente con **Zod**), y chat contextual multi-turno.
- **Seguridad:** la clave `GEMINI_API_KEY` reside exclusivamente en el backend; los documentos y entradas de usuario se envían etiquetados como datos/evidencia para mitigar *prompt injection*.

---

## Agentes especializados y orquestador

1. **Agente 1 — Analista de experiencias** (`server/agents/analyst.agent.js`): interpreta texto e imagen, clasifica el tipo de experiencia, detecta consultas fuera de dominio (`en_dominio: false`), información insuficiente o contradicciones, y define `herramientas_requeridas` y `terminos_busqueda`.
2. **Agente 2 — Investigador turístico** (`server/agents/researcher.agent.js`): ejecuta `knowledge_search` (RAG) y `geo_query` (geocodificación, rutas y POIs en paralelo), propone destinos respaldados por evidencia y guarda `recommendations` + `source_references`.
3. **Agente 3 — Planificador de itinerarios** (`server/agents/planner.agent.js`): construye un itinerario organizado por días y franjas horarias con costos marcados como estimación, advertencias y alternativas, persistiendo `itineraries` (`DRAFT` con `confirmationToken`) e `itinerary_activities`.
4. **Agente Conversacional** (`server/agents/chat.agent.js`): responde preguntas de seguimiento usando el caso original, el historial persistido (últimos 14 mensajes), los destinos, el itinerario y nuevas consultas RAG sobre la pregunta actual.

### Funcionamiento del orquestador (`server/orchestrator/orchestrator.js`)
- Ejecuta al **Analista** -> si `en_dominio === false`, detiene el flujo (`OUT_OF_SCOPE`).
- Si faltan datos indispensables o hay contradicciones, detiene el flujo (`NEEDS_CLARIFICATION`) y habilita el formulario de aclaraciones.
- Si la solicitud es suficiente, ejecuta al **Investigador**; si no logra verificar destinos, detiene el flujo sin inventar un itinerario.
- Si hay destinos verificados, ejecuta al **Planificador** y marca el caso como `COMPLETED`.

---

## Herramientas implementadas

| Herramienta | Archivo | Parámetros principales | Resultado verificable |
|---|---|---|---|
| `knowledge_search` | `server/tools/knowledgeSearch.tool.js` | `query`, `limit`, `category?` | Fragmentos con `documentId`, `documentName`, `chunkIndex`, `score` y texto |
| `geo_query` | `server/tools/geoQuery.tool.js` | `action` (`geocode`, `reverse`, `pois`, `route`), coordenadas/texto | Coordenadas OSM/ORS, POIs de Overpass, ruta GeoJSON (`RUTA_ORS`) o respaldo `LINEA_RECTA_CALCULADA` |
| `save_itinerary` | `server/tools/saveItinerary.tool.js` | `itineraryId`, `confirmationToken`, `userId` | Actualización de estado `DRAFT` → `SAVED` con fecha de confirmación |

---

## Sistema RAG

1. **Ingesta:** disponible desde `/documents` (`POST /api/documents`) o por lote mediante `npm run ingest` sobre la carpeta `documents/`.
2. **Extracción y validación:** valida extensión (`.pdf`, `.txt`, `.csv`), MIME, *magic bytes* de PDF, codificación UTF-8 y límite de 4 MB.
3. **Fragmentación:** `chunker.js` divide el texto en fragmentos de ~900 caracteres con 150 de solapamiento respetando párrafos.
4. **Recuperación en PostgreSQL:** migración `20261209203000_rag_fts_indexes` con columna generada `tsv` (`to_tsvector('spanish', content)`), índice GIN y extensión `pg_trgm` para combinar relevancia léxica (`ts_rank_cd`) y similitud por trigramas.

---

## Integración geográfica

- **Geocodificación:** OpenRouteService Geocode con respaldo automático a Nominatim (OpenStreetMap).
- **Puntos de interés:** Overpass API (`tourism`, `natural`, `leisure=park`).
- **Rutas y distancias:** OpenRouteService Directions v2 en GeoJSON (`RUTA_ORS`). Si `ORS_API_KEY` no está configurada o el servicio falla, informa el motivo y calcula distancia en línea recta (`LINEA_RECTA_CALCULADA`) mediante Haversine sin inventar rutas por carretera.
- **Caché persistente:** tabla `geo_cache` en PostgreSQL para respetar cuotas gratuitas.

---

## Modelo de datos (PostgreSQL + Prisma + DBeaver)

Esquema definido en `prisma/schema.prisma` con 15 tablas relacionales (`users`, `travel_cases`, `analyses`, `recommendations`, `itineraries`, `itinerary_activities`, `conversations`, `messages`, `documents`, `document_chunks`, `agent_executions`, `tool_executions`, `source_references`, `geo_cache`, `rate_limit_buckets`).

En `scripts/dbeaver_verification.sql` se incluyen consultas listas para auditar en DBeaver la trazabilidad completa de agentes, herramientas, fuentes citadas, itinerarios y conversaciones.

---

## Instalación y ejecución local

### 1. Clonar e instalar dependencias
```bash
npm install
npm install --prefix frontend
```

### 2. Configurar variables de entorno
Copia `.env.example` a `.env` y completa tus credenciales:
```bash
cp .env.example .env
```
Variables principales:
- `DATABASE_URL` y `DIRECT_URL`: cadenas de conexión PostgreSQL (Supabase).
- `GEMINI_API_KEY` y `GEMINI_MODEL=gemini-3.5-flash-lite`.
- `SESSION_SECRET`: cadena aleatoria para firmar hashes HMAC de sesión.
- `ORS_API_KEY` (opcional): clave gratuita de OpenRouteService.
- `NOMINATIM_USER_AGENT`: identificador de la aplicación.

### 3. Migrar base de datos e ingestar documentos iniciales
```bash
npx prisma migrate deploy
npm run db:seed
npm run ingest
```

### 4. Iniciar en desarrollo
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- API local: `http://localhost:3001/api/health`

---

## Despliegue en Vercel y GitHub

1. **Subir el repositorio a GitHub** (verificando que `.env` esté ignorado por `.gitignore`).
2. **Importar el proyecto en Vercel** (Framework Preset: *Other* o automático según `vercel.json`).
3. **Configurar variables de entorno en Vercel** (*Project Settings → Environment Variables*):
   - `NODE_ENV=production`
   - `SESSION_SECRET`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `DATABASE_URL`: URL del **Transaction pooler** de Supabase (puerto `6543`, compatible con IPv4 de Vercel)
   - `DIRECT_URL`: URL directa o Session pooler de Supabase
   - `NOMINATIM_USER_AGENT`
   - `ORS_API_KEY` (si aplica)
4. **Desplegar:** `vercel.json` ejecuta `prisma generate` + `vite build` y publica `api/index.js` como función serverless.

---

## Pruebas realizadas y resultados

Suite automatizada ejecutada con `npx vitest run` contra PostgreSQL (Supabase), Gemini API, RAG y OpenStreetMap:

- **Resultado:** **6 archivos de prueba aprobados, 25 de 25 pruebas exitosas** (`154.49 s`).
  - `tests/health.test.js` (4 pruebas): estado de API, cabeceras de seguridad, 404 uniforme y JSON inválido.
  - `tests/cases.test.js` (5 pruebas): validación de sesión y entrada, rechazo de imágenes con *magic bytes* falsos, flujo multimodal completo con los 3 agentes + confirmación de itinerario `SAVED` y detención en `OUT_OF_SCOPE`.
  - `tests/chat.test.js` (2 pruebas): validación, conversación multi-turno contextual, persistencia y recuperación de historial en PostgreSQL y aislamiento por sesión (`403`).
  - `tests/rag.test.js` (4 pruebas): fragmentación, recuperación sobre el corpus base, subida e indexación de TXT y rechazo de extensiones prohibidas.
  - `tests/geo.test.js` (4 pruebas): cálculo Haversine, geocodificación real con acierto en `geo_cache`, respaldo controlado sin ORS y validación de parámetros.
  - `tests/scenarios.test.js` (6 pruebas): escenarios sin presupuesto, sin ubicación (`NO_DISPONIBLE`), imagen ambigua, información contradictoria, fallo simulado de geolocalización y fallo simulado de Gemini con registro `FAILED` en PostgreSQL.

---

## Enlaces del proyecto

- **Repositorio en GitHub:** *(agregar URL tras hacer `git push`)*
- **Aplicación desplegada en Vercel:** *(agregar URL tras ejecutar `vercel --prod` o conectar en Vercel)*
