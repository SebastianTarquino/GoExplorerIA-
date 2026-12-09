import { GoogleGenAI } from '@google/genai';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

let cachedClient = null;

function getClient() {
  if (!config.gemini.apiKey) {
    throw AppError.unavailable(
      'El servicio de inteligencia artificial (GEMINI_API_KEY) no está configurado.',
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: config.gemini.apiKey });
  }
  return cachedClient;
}

/**
 * Construye las partes multimodales (texto + imagen opcional en base64).
 */
function buildParts(promptText, imageFile) {
  const parts = [{ text: promptText }];
  if (imageFile?.buffer && imageFile?.mimetype) {
    parts.push({
      inlineData: {
        mimeType: imageFile.mimetype,
        data: imageFile.buffer.toString('base64'),
      },
    });
  }
  return parts;
}

function mapGeminiError(err) {
  if (err instanceof AppError) return err;
  const status = err?.status || err?.code;
  const msg = String(err?.message || '');

  if (status === 429 || msg.includes('429') || msg.toLowerCase().includes('quota')) {
    return AppError.tooMany('Cuota de la API de Gemini temporalmente agotada. Intenta en unos segundos.');
  }
  if (status === 401 || status === 403 || msg.includes('API key')) {
    return AppError.unavailable('Credencial de Gemini API inválida o sin permisos.');
  }
  return AppError.upstream('Error al comunicarse con la API de Gemini.', {
    provider: 'gemini',
    reason: msg.slice(0, 200),
  });
}

/**
 * Genera una respuesta JSON estructurada usando responseSchema de Gemini
 * y la valida con un esquema Zod. Realiza 1 reintento si la validación falla.
 */
export async function generateStructuredJson({
  systemInstruction,
  promptText,
  imageFile = null,
  responseSchema,
  zodSchema,
  temperature = 0.2,
  model = config.gemini.model,
}) {
  const ai = getClient();
  const baseParts = buildParts(promptText, imageFile);

  let lastValidationError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const parts =
      attempt === 0
        ? baseParts
        : [
            ...baseParts,
            {
              text: `\n\nEl intento anterior no cumplió el esquema JSON (${lastValidationError}). Corrige el formato y devuelve exclusivamente JSON válido.`,
            },
          ];

    let rawText = '';
    for (let netAttempt = 0; netAttempt < 2; netAttempt += 1) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
          config: {
            systemInstruction,
            temperature,
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
        rawText = response?.text || '';
        break;
      } catch (err) {
        const mapped = mapGeminiError(err);
        if (netAttempt === 0 && mapped.status >= 500) {
          await new Promise((r) => setTimeout(r, 1000));
          continue;
        }
        throw mapped;
      }
    }

    try {
      const parsedJson = JSON.parse(rawText);
      const validated = zodSchema.parse(parsedJson);
      return validated;
    } catch (err) {
      lastValidationError = err?.message || 'JSON inválido';
    }
  }

  throw AppError.upstream('La IA devolvió una respuesta que no cumple el formato estructurado esperado.', {
    validationError: lastValidationError,
  });
}

/**
 * Genera texto plano/markdown para conversaciones contextuales.
 */
export async function generateText({
  systemInstruction,
  contents,
  temperature = 0.4,
  model = config.gemini.model,
}) {
  const ai = getClient();
  try {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature,
      },
    });
    const text = response?.text?.trim();
    if (!text) {
      throw AppError.upstream('La IA devolvió una respuesta vacía.');
    }
    return text;
  } catch (err) {
    throw mapGeminiError(err);
  }
}
