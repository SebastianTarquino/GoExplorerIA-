import { z } from 'zod';
import { saveItineraryTool } from '../tools/saveItinerary.tool.js';

const ParamsSchema = z.object({
  id: z.string().uuid('Identificador de itinerario inválido'),
});

const BodySchema = z.object({
  confirmationToken: z.string().uuid('Token de confirmación requerido'),
});

export async function confirmItinerary(req, res) {
  const { id } = ParamsSchema.parse(req.params);
  const { confirmationToken } = BodySchema.parse(req.body);

  const result = await saveItineraryTool.execute({
    itineraryId: id,
    confirmationToken,
    userId: req.user.id,
  });

  res.json(result);
}
