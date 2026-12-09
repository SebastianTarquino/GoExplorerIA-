import { Type } from '@google/genai';
import { z } from 'zod';

export const ALLOWED_TOOLS = ['rag', 'geo_geocode', 'geo_route', 'geo_pois'];

export const AnalystOutputSchema = z.object({
  tipo_experiencia: z.string().min(1).max(80),
  presupuesto: z.number().nonnegative().nullable(),
  duracion: z.string().max(60).nullable(),
  preferencias: z.array(z.string().min(1).max(60)).max(15),
  ubicacion_usuario: z.string().max(150).nullable(),
  analisis_imagen: z.string().max(1000).nullable(),
  en_dominio: z.boolean(),
  informacion_insuficiente: z.boolean(),
  aclaraciones: z.array(z.string().min(1).max(300)).max(6),
  contradicciones: z.array(z.string().min(1).max(300)).max(6),
  herramientas_requeridas: z.array(z.enum(['rag', 'geo_geocode', 'geo_route', 'geo_pois'])).max(4),
  terminos_busqueda: z.array(z.string().min(1).max(80)).max(10),
});

export const AnalystGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    tipo_experiencia: {
      type: Type.STRING,
      description: 'Categoría principal (ej. Naturaleza, Cultura, Aventura, Gastronomía, Relajación, Fuera de dominio).',
    },
    presupuesto: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Presupuesto numérico en COP si fue indicado por el usuario, o null si no se indicó.',
    },
    duracion: {
      type: Type.STRING,
      nullable: true,
      description: 'Duración textual (ej. "2 días"), o null si no se indicó.',
    },
    preferencias: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Lista de preferencias turísticas identificadas.',
    },
    ubicacion_usuario: {
      type: Type.STRING,
      nullable: true,
      description: 'Ciudad o ubicación de origen del usuario, o null si no se conoce.',
    },
    analisis_imagen: {
      type: Type.STRING,
      nullable: true,
      description: 'Descripción de la imagen adjunta y qué tipo de destino o ambiente sugiere; null si no hay imagen.',
    },
    en_dominio: {
      type: Type.BOOLEAN,
      description: 'true si la solicitud trata sobre turismo, viajes o experiencias; false si es ajena al propósito de la app.',
    },
    informacion_insuficiente: {
      type: Type.BOOLEAN,
      description: 'true si faltan datos indispensables (como qué busca o presupuesto/tiempo cuando son críticos) para recomendar.',
    },
    aclaraciones: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Preguntas concretas para el usuario si falta información o hay contradicciones.',
    },
    contradicciones: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Contradicciones detectadas (ej. experiencia de lujo con presupuesto muy bajo).',
    },
    herramientas_requeridas: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: ALLOWED_TOOLS,
      },
      description: 'Herramientas que el siguiente agente debe consultar.',
    },
    terminos_busqueda: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Palabras clave en español para buscar en documentos turísticos (RAG) y lugares.',
    },
  },
  required: [
    'tipo_experiencia',
    'presupuesto',
    'duracion',
    'preferencias',
    'ubicacion_usuario',
    'analisis_imagen',
    'en_dominio',
    'informacion_insuficiente',
    'aclaraciones',
    'contradicciones',
    'herramientas_requeridas',
    'terminos_busqueda',
  ],
};
