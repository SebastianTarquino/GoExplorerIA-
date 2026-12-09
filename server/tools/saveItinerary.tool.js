import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/AppError.js';

export const SaveItineraryParamsSchema = z.object({
  itineraryId: z.string().uuid('Identificador de itinerario inválido'),
  confirmationToken: z.string().uuid('Token de confirmación inválido'),
  userId: z.string().uuid(),
});

/**
 * Herramienta 3 del sistema: Guardar itinerario confirmado en PostgreSQL.
 * Requiere confirmación explícita del usuario mediante confirmationToken.
 */
export const saveItineraryTool = {
  name: 'save_itinerary',
  description:
    'Confirma y persiste de forma definitiva un itinerario borrador en PostgreSQL tras la autorización del usuario.',
  parametersSchema: SaveItineraryParamsSchema,

  async execute(rawParams) {
    const { itineraryId, confirmationToken, userId } = SaveItineraryParamsSchema.parse(rawParams);

    const itinerary = await prisma.itinerary.findUnique({
      where: { id: itineraryId },
      include: { travelCase: { select: { id: true, userId: true } } },
    });

    if (!itinerary) {
      throw AppError.notFound('Itinerario no encontrado');
    }
    if (itinerary.travelCase.userId !== userId) {
      throw AppError.forbidden('No tienes permiso para confirmar este itinerario');
    }
    if (itinerary.status === 'SAVED') {
      return {
        tool: 'save_itinerary',
        itineraryId: itinerary.id,
        status: 'SAVED',
        confirmedAt: itinerary.confirmedAt,
        alreadySaved: true,
      };
    }
    if (!itinerary.confirmationToken || itinerary.confirmationToken !== confirmationToken) {
      throw AppError.conflict('Se requiere confirmación explícita válida antes de guardar el itinerario.');
    }

    const updated = await prisma.itinerary.update({
      where: { id: itineraryId },
      data: {
        status: 'SAVED',
        confirmedAt: new Date(),
      },
    });

    return {
      tool: 'save_itinerary',
      itineraryId: updated.id,
      status: updated.status,
      confirmedAt: updated.confirmedAt,
      alreadySaved: false,
    };
  },
};
