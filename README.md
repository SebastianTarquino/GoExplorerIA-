# GoExplorerIA - Planea tu viaje

Plataforma web de turismo y planificación de experiencias que usa inteligencia artificial multimodal (Gemini), recuperación aumentada (RAG), geolocalización (OpenStreetMap / OpenRouteService), agentes especializados y un orquestador, con persistencia en PostgreSQL.

> 🚧 README en construcción. La versión completa se entrega en la Fase K.

## Estado por fases

| Fase | Descripción | Estado |
|---|---|---|
| A | Inspección de referencia y arquitectura | ✅ |
| B | Estructura, React + Vite, API serverless | ✅ |
| C | PostgreSQL + Prisma + DBeaver | ⏳ |
| D–K | Interfaz, IA, RAG, geo, agentes, chat, pruebas, despliegue | ⏳ |

## Estructura

```
api/index.js        Único punto de entrada serverless (Vercel)
server/             Lógica del backend (app Express sin listen, rutas, controladores, servicios, agentes, herramientas)
frontend/           React + Vite + Tailwind + React Router + Leaflet
prisma/             Modelo de datos y migraciones (Fase C)
documents/          Corpus turístico propio para RAG (Fase F)
tests/              Pruebas con Vitest + Supertest
```

## Ejecución local

```bash
npm install
npm install --prefix frontend
cp .env.example .env      # completar valores
npm run dev               # API en :3001 y frontend en :5173
npm test
```
