import crypto from 'node:crypto';
import { prisma } from '../lib/prisma.js';
import { generateStructuredJson } from '../services/gemini.service.js';
import { PlannerGeminiSchema, PlannerOutputSchema } from '../schemas/planner.schema.js';

const SYSTEM_INSTRUCTION = `Eres el Agente 3 (Planificador de itinerarios) de GoExplorerIA.
Tu tarea es construir un itinerario organizado por días y actividades usando ÚNICAMENTE los destinos verificados por el Agente Investigador y las condiciones del viajero.
Reglas obligatorias:
1. Genera exactamente el número de días solicitado (si no se indicó, usa 2 días).
2. Cada actividad debe marcar es_estimacion = true cuando incluya costo_estimado_cop.
3. Incluye advertencias claras si el presupuesto es ajustado, si hay distancias en línea recta o no disponibles, o si se recomienda reserva previa.
4. Cita la fuente en cada actividad (nombre de documento o "OpenStreetMap / estimación de ruta").
5. Sugiere 1 o 2 alternativas concretas en alternativas[].`;

/**
 * Ejecuta el Agente 3 (Planificador de itinerarios) y persiste
 * Itinerary (estado DRAFT con confirmationToken) + ItineraryActivity[].
 */
export async function runPlannerAgent({
  travelCase,
  analysis,
  recommendations,
  stepOrder = 3,
}) {
  const startedAt = Date.now();
  const targetDays = travelCase.durationDays || 2;

  const execution = await prisma.agentExecution.create({
    data: {
      travelCaseId: travelCase.id,
      agentName: 'planner',
      stepOrder,
      inputSummary: {
        targetDays,
        budgetCop: travelCase.budgetCop,
        recommendationsCount: recommendations.length,
      },
      status: 'RUNNING',
    },
  });

  try {
    const recSummary = recommendations
      .map((r, idx) =>
        [
          `Opción ${idx + 1}: ${r.destinationName} (${r.locationLabel})`,
          `  - Verificación: ${r.verificationLevel}`,
          `  - Distancia: ${r.distanceKm != null ? `${r.distanceKm} km (${r.distanceType})` : 'No disponible'}`,
          `  - Presupuesto estimado: ${r.estimatedBudgetCop ?? 'No estimado'} COP`,
          `  - Actividades posibles: ${(r.possibleActivities || []).join(', ')}`,
          `  - POIs cercanos (OSM): ${(r.pois || []).map((p) => p.name).join(', ') || 'Ninguno consultado'}`,
          `  - Fuentes: ${r.sourceSummary || 'Sin fuente documental'}`,
        ].join('\n'),
      )
      .join('\n\n');

    const promptText = [
      `Solicitud original: ${travelCase.queryText}`,
      `Tipo de experiencia: ${analysis.tipo_experiencia}`,
      `Duración solicitada: ${targetDays} día(s)`,
      `Presupuesto disponible (COP): ${travelCase.budgetCop ?? 'No especificado'}`,
      `\nDestinos investigados y verificados:\n${recSummary}`,
    ].join('\n');

    const plan = await generateStructuredJson({
      systemInstruction: SYSTEM_INSTRUCTION,
      promptText,
      responseSchema: PlannerGeminiSchema,
      zodSchema: PlannerOutputSchema,
      temperature: 0.25,
    });

    const confirmationToken = crypto.randomUUID();
    const activitiesFlat = [];
    for (const day of plan.dias) {
      day.actividades.forEach((act, idx) => {
        activitiesFlat.push({
          dayNumber: day.dia,
          orderIndex: idx + 1,
          timeSlot: act.hora,
          title: act.titulo,
          placeName: act.lugar,
          description: act.descripcion,
          estimatedCostCop: act.costo_estimado_cop,
          isEstimate: act.es_estimacion,
          sourceLabel: act.fuente,
        });
      });
    }

    const itinerary = await prisma.itinerary.create({
      data: {
        travelCaseId: travelCase.id,
        title: plan.titulo,
        summary: plan.resumen,
        totalDays: plan.dias.length,
        estimatedTotalCop: plan.costo_total_estimado_cop,
        warnings: plan.advertencias,
        alternatives: plan.alternativas,
        status: 'DRAFT',
        confirmationToken,
        activities: {
          create: activitiesFlat,
        },
      },
      include: {
        activities: { orderBy: [{ dayNumber: 'asc' }, { orderIndex: 'asc' }] },
      },
    });

    const durationMs = Date.now() - startedAt;
    await prisma.agentExecution.update({
      where: { id: execution.id },
      data: {
        outputJson: {
          itineraryId: itinerary.id,
          title: itinerary.title,
          totalDays: itinerary.totalDays,
          activitiesCount: activitiesFlat.length,
        },
        status: 'SUCCESS',
        durationMs,
      },
    });

    return { itinerary };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    await prisma.agentExecution.update({
      where: { id: execution.id },
      data: { status: 'FAILED', durationMs, errorMessage: err.message },
    });
    throw err;
  }
}
