import { prisma } from '../lib/prisma.js';

/**
 * Ejecuta una herramienta registrando su trazabilidad en ToolExecution.
 * Nunca almacena cadenas de pensamiento internas del modelo.
 */
export async function runTrackedTool({ agentExecutionId, toolName, inputParams, fn }) {
  const startedAt = Date.now();
  const record = await prisma.toolExecution.create({
    data: {
      agentExecutionId,
      toolName,
      inputParams,
      status: 'RUNNING',
    },
  });

  try {
    const data = await fn();
    const durationMs = Date.now() - startedAt;

    // Resumimos GeoJSON pesado en la traza para mantener consultas ligeras en DBeaver
    const tracePayload =
      data && typeof data === 'object' && 'routeGeoJson' in data
        ? { ...data, routeGeoJson: data.routeGeoJson ? '[GeoJSON omitido en traza]' : null }
        : data;

    await prisma.toolExecution.update({
      where: { id: record.id },
      data: {
        outputResult: tracePayload,
        status: 'SUCCESS',
        durationMs,
      },
    });

    return { ok: true, data };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    await prisma.toolExecution.update({
      where: { id: record.id },
      data: {
        status: 'FAILED',
        durationMs,
        errorMessage: err.message,
      },
    });
    return { ok: false, error: err.message };
  }
}
