-- ============================================================================
-- GoExplorerIA - Consultas de verificación y trazabilidad en DBeaver
-- ============================================================================

-- 1. Resumen de casos de viaje recientes y su estado
SELECT id, "queryText", "budgetCop", "durationDays", "experienceType", status, "createdAt"
FROM travel_cases
ORDER BY "createdAt" DESC
LIMIT 20;

-- 2. Trazabilidad completa de agentes y herramientas por caso
SELECT
  tc.id AS case_id,
  tc.status AS case_status,
  ae."stepOrder",
  ae."agentName",
  ae.status AS agent_status,
  ae."durationMs" AS agent_ms,
  te."toolName",
  te.status AS tool_status,
  te."durationMs" AS tool_ms,
  te."errorMessage"
FROM travel_cases tc
JOIN agent_executions ae ON ae."travelCaseId" = tc.id
LEFT JOIN tool_executions te ON te."agentExecutionId" = ae.id
ORDER BY tc."createdAt" DESC, ae."stepOrder" ASC, te."createdAt" ASC;

-- 3. Destinos recomendados y fuentes documentales / geográficas asociadas
SELECT
  r."destinationName",
  r."distanceKm",
  r."distanceType",
  r."verificationLevel",
  sr."sourceType",
  sr."sourceTitle",
  sr."relevanceScore"
FROM recommendations r
LEFT JOIN source_references sr ON sr."recommendationId" = r.id
ORDER BY r."createdAt" DESC;

-- 4. Itinerarios guardados vs borradores y cantidad de actividades
SELECT
  i.id,
  i.title,
  i.status,
  i."totalDays",
  i."estimatedTotalCop",
  i."confirmedAt",
  COUNT(ia.id) AS total_activities
FROM itineraries i
LEFT JOIN itinerary_activities ia ON ia."itineraryId" = i.id
GROUP BY i.id
ORDER BY i."createdAt" DESC;

-- 5. Historial de conversaciones y mensajes
SELECT
  c."travelCaseId",
  m.role,
  LEFT(m.content, 120) AS preview,
  m."createdAt"
FROM conversations c
JOIN messages m ON m."conversationId" = c.id
ORDER BY m."createdAt" DESC
LIMIT 30;

-- 6. Documentos indexados y total de fragmentos para RAG
SELECT id, filename, category, status, "chunkCount", "createdAt"
FROM documents
ORDER BY "createdAt" DESC;
