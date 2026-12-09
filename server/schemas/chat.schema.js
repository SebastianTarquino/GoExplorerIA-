import { z } from 'zod';

export const ChatCaseParamSchema = z.object({
  caseId: z.string().uuid('Identificador de caso inválido'),
});

export const ChatMessageBodySchema = z.object({
  message: z
    .string({ required_error: 'Escribe un mensaje para el asistente' })
    .trim()
    .min(2, 'El mensaje debe tener al menos 2 caracteres')
    .max(1500, 'El mensaje no debe superar los 1500 caracteres'),
});
