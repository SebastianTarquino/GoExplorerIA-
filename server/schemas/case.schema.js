import { z } from 'zod';

const optionalNumber = (schema) =>
  z.preprocess((val) => {
    if (val === undefined || val === null || val === '') return undefined;
    const n = Number(val);
    return Number.isNaN(n) ? val : n;
  }, schema.optional());

const preferencesPreprocess = z.preprocess((val) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}, z.array(z.string().min(1).max(40)).max(12));

export const CreateCaseSchema = z.object({
  queryText: z
    .string({ required_error: 'Describe qué tipo de viaje o experiencia buscas' })
    .trim()
    .min(8, 'Describe tu viaje con al menos 8 caracteres')
    .max(2000, 'La descripción no debe superar los 2000 caracteres'),
  budgetCop: optionalNumber(
    z.number().int('El presupuesto debe ser un número entero').min(0).max(500_000_000),
  ),
  durationDays: optionalNumber(
    z.number().int('La duración debe ser un número entero de días').min(1).max(30),
  ),
  experienceType: z.string().trim().max(60).optional(),
  preferences: preferencesPreprocess.default([]),
  originLabel: z.string().trim().max(120).optional(),
  originLat: optionalNumber(z.number().min(-90).max(90)),
  originLon: optionalNumber(z.number().min(-180).max(180)),
});

export const CaseIdParamSchema = z.object({
  id: z.string().uuid('Identificador de caso inválido'),
});

export const ReanalyzeCaseSchema = z.object({
  clarificationText: z.string().trim().min(2, 'Escribe una aclaración válida').max(1000).optional(),
  budgetCop: optionalNumber(z.number().int().min(0).max(500_000_000)),
  durationDays: optionalNumber(z.number().int().min(1).max(30)),
  originLabel: z.string().trim().max(120).optional(),
});
