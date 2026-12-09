import { Type } from '@google/genai';
import { z } from 'zod';

export const ResearcherCandidateSchema = z.object({
  destinos: z
    .array(
      z.object({
        nombre: z.string().min(2).max(120),
        ubicacion: z.string().min(2).max(150),
        descripcion: z.string().min(10).max(800),
        caracteristicas_principales: z.array(z.string().min(2).max(100)).min(1).max(8),
        motivo_recomendacion: z.string().min(10).max(600),
        actividades_posibles: z.array(z.string().min(2).max(120)).min(1).max(8),
        presupuesto_estimado_cop: z.number().nonnegative().nullable(),
        chunk_ids_citados: z.array(z.string()).max(8),
        fuente_resumen: z.string().min(2).max(300),
      }),
    )
    .min(1)
    .max(3),
});

export const ResearcherGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    destinos: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nombre: { type: Type.STRING, description: 'Nombre del destino turístico (ej. Villa de Leyva).' },
          ubicacion: { type: Type.STRING, description: 'Municipio, departamento y país (ej. Villa de Leyva, Boyacá, Colombia).' },
          descripcion: { type: Type.STRING, description: 'Descripción clara y objetiva del destino.' },
          caracteristicas_principales: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          motivo_recomendacion: { type: Type.STRING, description: 'Por qué encaja con la solicitud y presupuesto.' },
          actividades_posibles: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          presupuesto_estimado_cop: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Estimación aproximada en COP para la duración indicada.',
          },
          chunk_ids_citados: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'IDs exactos de los fragmentos <fuente id="..."> utilizados para respaldar este destino.',
          },
          fuente_resumen: {
            type: Type.STRING,
            description: 'Nombre de la guía o documento de respaldo, o "Conocimiento general (sin guía interna)".',
          },
        },
        required: [
          'nombre',
          'ubicacion',
          'descripcion',
          'caracteristicas_principales',
          'motivo_recomendacion',
          'actividades_posibles',
          'presupuesto_estimado_cop',
          'chunk_ids_citados',
          'fuente_resumen',
        ],
      },
    },
  },
  required: ['destinos'],
};
