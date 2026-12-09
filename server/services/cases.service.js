import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';
import { orchestrateTravelCase } from '../orchestrator/orchestrator.js';

/**
 * Redondea coordenadas a 3 decimales (~110 m) por minimización de datos (Ley 1581/2012).
 */
function roundCoord(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  return Math.round(value * 1000) / 1000;
}

export async function createTravelCase({ userId, data, imageFile }) {
  const hasLat = typeof data.originLat === 'number';
  const hasLon = typeof data.originLon === 'number';
  if (hasLat !== hasLon) {
    throw AppError.badRequest('Debes enviar tanto originLat como originLon');
  }

  const travelCase = await prisma.travelCase.create({
    data: {
      userId,
      queryText: data.queryText,
      budgetCop: data.budgetCop ?? null,
      durationDays: data.durationDays ?? null,
      experienceType: data.experienceType ?? null,
      preferences: data.preferences ?? [],
      originLabel: data.originLabel ?? null,
      originLat: hasLat ? roundCoord(data.originLat) : null,
      originLon: hasLon ? roundCoord(data.originLon) : null,
      status: 'PENDING',
      conversation: {
        create: {},
      },
    },
  });

  await orchestrateTravelCase({
    travelCase,
    imageFile,
    startingStepOrder: 1,
  });

  return getUserCaseById(userId, travelCase.id);
}

export async function reanalyzeTravelCase({ userId, caseId, input }) {
  const existing = await getUserCaseById(userId, caseId);
  const nextQueryText = input.clarificationText
    ? `${existing.queryText}\nAclaración del viajero: ${input.clarificationText}`
    : existing.queryText;

  const updated = await prisma.travelCase.update({
    where: { id: existing.id },
    data: {
      queryText: nextQueryText,
      budgetCop: input.budgetCop !== undefined ? input.budgetCop : existing.budgetCop,
      durationDays: input.durationDays !== undefined ? input.durationDays : existing.durationDays,
      originLabel: input.originLabel !== undefined ? input.originLabel : existing.originLabel,
      status: 'PENDING',
      errorMessage: null,
    },
  });

  const nextStep = (existing.agentExecutions?.length || 0) + 1;

  await orchestrateTravelCase({
    travelCase: updated,
    imageFile: null,
    startingStepOrder: nextStep,
  });

  return getUserCaseById(userId, updated.id);
}

export async function listUserCases(userId) {
  return prisma.travelCase.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: {
      id: true,
      queryText: true,
      budgetCop: true,
      durationDays: true,
      experienceType: true,
      preferences: true,
      originLabel: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          recommendations: true,
          itineraries: true,
        },
      },
    },
  });
}

export async function getUserCaseById(userId, caseId) {
  const travelCase = await prisma.travelCase.findUnique({
    where: { id: caseId },
    include: {
      analyses: { orderBy: { createdAt: 'desc' } },
      recommendations: {
        orderBy: { createdAt: 'asc' },
        include: { sourceReferences: true },
      },
      itineraries: {
        orderBy: { createdAt: 'desc' },
        include: {
          activities: { orderBy: [{ dayNumber: 'asc' }, { orderIndex: 'asc' }] },
        },
      },
      conversation: {
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            include: { sourceReferences: true },
          },
        },
      },
      agentExecutions: {
        orderBy: { stepOrder: 'asc' },
        include: {
          toolExecutions: { orderBy: { createdAt: 'asc' } },
        },
      },
    },
  });

  if (!travelCase) {
    throw AppError.notFound('Caso de viaje no encontrado');
  }
  if (travelCase.userId !== userId) {
    throw AppError.forbidden('No tienes permiso para acceder a este caso');
  }
  return travelCase;
}

export async function deleteUserCase(userId, caseId) {
  const existing = await prisma.travelCase.findUnique({
    where: { id: caseId },
    select: { id: true, userId: true },
  });
  if (!existing) {
    throw AppError.notFound('Caso de viaje no encontrado');
  }
  if (existing.userId !== userId) {
    throw AppError.forbidden('No tienes permiso para eliminar este caso');
  }

  await prisma.travelCase.delete({ where: { id: caseId } });
  return { deleted: true, id: caseId };
}
