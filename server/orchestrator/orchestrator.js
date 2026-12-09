import { prisma } from '../lib/prisma.js';
import { runAnalystAgent } from '../agents/analyst.agent.js';
import { runResearcherAgent } from '../agents/researcher.agent.js';
import { runPlannerAgent } from '../agents/planner.agent.js';

/**
 * Orquestador central de agentes.
 * Toma decisiones reales basadas en los resultados de cada agente:
 * - Si el caso está fuera de dominio -> detiene el flujo (OUT_OF_SCOPE).
 * - Si falta información indispensable o hay contradicciones -> detiene y pide aclaraciones (NEEDS_CLARIFICATION).
 * - Si es suficiente -> ejecuta Investigador (RAG + Geo) -> si hay destinos -> ejecuta Planificador.
 */
export async function orchestrateTravelCase({
  travelCase,
  imageFile = null,
  startingStepOrder = 1,
}) {
  try {
    // Paso 1: Agente Analista
    const { structured: analysis } = await runAnalystAgent({
      travelCase,
      imageFile,
      stepOrder: startingStepOrder,
    });

    if (!analysis.en_dominio) {
      await prisma.travelCase.update({
        where: { id: travelCase.id },
        data: {
          experienceType: analysis.tipo_experiencia,
          status: 'OUT_OF_SCOPE',
        },
      });
      return { status: 'OUT_OF_SCOPE', analysis };
    }

    if (analysis.informacion_insuficiente || analysis.contradicciones.length > 0) {
      await prisma.travelCase.update({
        where: { id: travelCase.id },
        data: {
          experienceType: analysis.tipo_experiencia,
          status: 'NEEDS_CLARIFICATION',
        },
      });
      return { status: 'NEEDS_CLARIFICATION', analysis };
    }

    // Paso 2: Agente Investigador turístico (RAG + Geo)
    const { recommendations } = await runResearcherAgent({
      travelCase,
      analysis,
      stepOrder: startingStepOrder + 1,
    });

    if (!recommendations || recommendations.length === 0) {
      await prisma.travelCase.update({
        where: { id: travelCase.id },
        data: {
          experienceType: analysis.tipo_experiencia,
          status: 'NEEDS_CLARIFICATION',
          errorMessage: 'No se encontraron destinos verificables para los criterios indicados.',
        },
      });
      return { status: 'NEEDS_CLARIFICATION', analysis, recommendations: [] };
    }

    // Paso 3: Agente Planificador de itinerarios
    const { itinerary } = await runPlannerAgent({
      travelCase,
      analysis,
      recommendations,
      stepOrder: startingStepOrder + 2,
    });

    await prisma.travelCase.update({
      where: { id: travelCase.id },
      data: {
        experienceType: analysis.tipo_experiencia,
        status: 'COMPLETED',
        errorMessage: null,
      },
    });

    return { status: 'COMPLETED', analysis, recommendations, itinerary };
  } catch (err) {
    await prisma.travelCase.update({
      where: { id: travelCase.id },
      data: {
        status: 'FAILED',
        errorMessage: err.message,
      },
    });
    throw err;
  }
}
