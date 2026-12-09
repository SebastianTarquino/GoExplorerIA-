import { Type } from '@google/genai';
import { z } from 'zod';

export const PlannerOutputSchema = z.object({
  titulo: z.string().min(3).max(150),
  resumen: z.string().min(10).max(800),
  costo_total_estimado_cop: z.number().nonnegative().nullable(),
  advertencias: z.array(z.string().min(3).max(300)).max(6),
  alternativas: z.array(z.string().min(3).max(300)).max(5),
  dias: z
    .array(
      z.object({
        dia: z.number().int().min(1).max(30),
        actividades: z
          .array(
            z.object({
              hora: z.string().min(2).max(40),
              titulo: z.string().min(3).max(150),
              lugar: z.string().min(2).max(150),
              descripcion: z.string().min(5).max(400),
              costo_estimado_cop: z.number().nonnegative().nullable(),
              es_estimacion: z.boolean(),
              fuente: z.string().min(2).max(180),
            }),
          )
          .min(1)
          .max(8),
      }),
    )
    .min(1)
    .max(30),
});

export const PlannerGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    titulo: { type: Type.STRING, description: 'Título descriptivo del itinerario.' },
    resumen: { type: Type.STRING, description: 'Resumen general de la experiencia planeada.' },
    costo_total_estimado_cop: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Suma estimada total en COP (siempre marcada como estimación).',
    },
    advertencias: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Advertencias sobre presupuesto, clima, reservas o distancias no verificadas.',
    },
    alternativas: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Opciones alternativas sugeridas si el usuario desea variar.',
    },
    dias: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dia: { type: Type.INTEGER },
          actividades: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                hora: { type: Type.STRING, description: 'Franja horaria sugerida (ej. "08:30 a. m.").' },
                titulo: { type: Type.STRING },
                lugar: { type: Type.STRING },
                descripcion: { type: Type.STRING },
                costo_estimado_cop: { type: Type.NUMBER, nullable: true },
                es_estimacion: { type: Type.BOOLEAN },
                fuente: { type: Type.STRING },
              },
              required: [
                'hora',
                'titulo',
                'lugar',
                'descripcion',
                'costo_estimado_cop',
                'es_estimacion',
                'fuente',
              ],
            },
          },
        },
        required: ['dia', 'actividades'],
      },
    },
  },
  required: ['titulo', 'resumen', 'costo_total_estimado_cop', 'advertencias', 'alternativas', 'dias'],
};
