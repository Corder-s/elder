/**
 * ElderCare OS — Extraction Validation & Prompt Injection Defense Engine
 */

import { detectPromptInjection } from '@/lib/ai/ai-service';
import type { ClassificationResult, ExtractedFieldsMap, OcrResult } from './types';

export interface ValidationOutcome {
  promptInjectionDetected: boolean;
  requiresManualReview: boolean;
  warnings: string[];
  uncertaintyFlags: string[];
}

export function validateExtractionResult(params: {
  ocr: OcrResult;
  classification: ClassificationResult;
  fields: ExtractedFieldsMap;
}): ValidationOutcome {
  const warnings: string[] = [...params.ocr.warnings];
  const uncertaintyFlags: string[] = [];
  const promptInjectionDetected = detectPromptInjection(params.ocr.fullText);

  if (promptInjectionDetected) {
    warnings.push(
      'Potential prompt-injection pattern detected in document text. Treated strictly as untrusted data; manual review enforced.'
    );
  }

  if (!params.ocr.readable) {
    warnings.push('Document text could not be automatically read; manual review required.');
    uncertaintyFlags.push('unreadable_document_text');
  }

  if (params.classification.lowConfidence) {
    warnings.push(
      `Low classification confidence (${Math.round(params.classification.confidence * 100)}%); manual classification confirmation required.`
    );
    uncertaintyFlags.push('low_classification_confidence');
  }

  for (const [k, f] of Object.entries(params.fields)) {
    if (f.value === null || f.value === undefined || f.value === '') {
      uncertaintyFlags.push(`missing:${k}`);
    }
  }

  // Validate phone format if extracted
  const phoneField = params.fields.contactPhone;
  if (phoneField?.value && typeof phoneField.value === 'string') {
    const digits = phoneField.value.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      warnings.push('Extracted contactPhone format looks unusual; verify before saving.');
      uncertaintyFlags.push('unusual_phone_format');
    }
  }

  return {
    promptInjectionDetected,
    requiresManualReview: true, // Always requires human sign-off before becoming an official record
    warnings,
    uncertaintyFlags,
  };
}
