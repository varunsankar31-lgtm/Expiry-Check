/**
 * FILE: server/02_ai_engine/geminiClient.ts
 * ROLE: Builds the Gemini SDK client and executes structured OCR vision requests with transient retry.
 * USED BY: server/04_routes/scanRoute.ts
 * DEPENDS ON: server/01_core/runtimeConfig.ts, server/02_ai_engine/ocrPrompt.ts, server/02_ai_engine/labelNormalizer.ts
 */

import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { GEMINI_MODEL, getServerGeminiApiKey } from '../01_core/runtimeConfig.ts';
import {
  normalizeExtractedPayload,
  type ExtractedLabelFields,
} from './labelNormalizer.ts';
import { OCR_SYSTEM_INSTRUCTION } from './ocrPrompt.ts';

const LABEL_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    product_name: {
      type: Type.STRING,
      nullable: true,
      description: 'Concise 1-4 word product name or null.',
    },
    manufacture_date: {
      type: Type.STRING,
      nullable: true,
      description: 'Manufacture date in YYYY-MM-DD format or null.',
    },
    printed_expiry_date: {
      type: Type.STRING,
      nullable: true,
      description: 'Printed expiry or best-before date in YYYY-MM-DD format or null.',
    },
    shelf_life_months: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Shelf life in months from manufacture date, or null.',
    },
    pao_months: {
      type: Type.NUMBER,
      nullable: true,
      description: 'Period After Opening months from open-jar icon (e.g. 12), or null.',
    },
    confidence: {
      type: Type.STRING,
      description: 'One of "high", "medium", or "low".',
    },
  },
  required: [
    'product_name',
    'manufacture_date',
    'printed_expiry_date',
    'shelf_life_months',
    'pao_months',
    'confidence',
  ],
};

function isTransientError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : '';
  return (
    message.includes('503') ||
    message.includes('500') ||
    message.includes('UNAVAILABLE') ||
    message.includes('ETIMEDOUT') ||
    message.includes('fetch failed')
  );
}

export function getGeminiClient(overrideApiKey?: string | null): GoogleGenAI | null {
  const apiKey = (overrideApiKey || getServerGeminiApiKey() || '').trim();
  if (!apiKey) return null;

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function extractLabelFromImage(params: {
  ai: GoogleGenAI;
  mimeType: string;
  base64Data: string;
}): Promise<ExtractedLabelFields> {
  const { ai, mimeType, base64Data } = params;

  const invokeModel = () =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: 'Extract raw label fields as strict JSON only.' },
        ],
      },
      config: {
        systemInstruction: OCR_SYSTEM_INSTRUCTION,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        responseMimeType: 'application/json',
        responseSchema: LABEL_RESPONSE_SCHEMA,
      },
    });

  let response;
  try {
    response = await invokeModel();
  } catch (firstError: unknown) {
    if (!isTransientError(firstError)) throw firstError;
    await new Promise((resolve) => setTimeout(resolve, 650));
    response = await invokeModel();
  }

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('EMPTY_SCANNER_RESPONSE');
  }

  const cleanedJson = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
  } catch {
    throw new Error('INVALID_SCANNER_JSON');
  }

  return normalizeExtractedPayload(parsed);
}
