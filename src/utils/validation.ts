import { ErrorCode, KnowledgeError } from '../types/index.js';

/**
 * Validate that required fields are present
 */
export function validateRequired(obj: any, fields: string[], context: string): void {
  for (const field of fields) {
    if (obj[field] === undefined || obj[field] === null) {
      throw new KnowledgeError(
        ErrorCode.INVALID_INPUT,
        `Missing required field '${field}' in ${context}`
      );
    }
  }
}

/**
 * Validate string field
 */
export function validateString(
  value: any,
  fieldName: string,
  options?: { minLength?: number; maxLength?: number; pattern?: RegExp }
): void {
  if (typeof value !== 'string') {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be a string`
    );
  }

  if (options?.minLength !== undefined && value.length < options.minLength) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be at least ${options.minLength} characters long`
    );
  }

  if (options?.maxLength !== undefined && value.length > options.maxLength) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be at most ${options.maxLength} characters long`
    );
  }

  if (options?.pattern && !options.pattern.test(value)) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' has invalid format`
    );
  }
}

/**
 * Validate array field
 */
export function validateArray(
  value: any,
  fieldName: string,
  options?: { minLength?: number; itemValidator?: (item: any, index: number) => void }
): void {
  if (!Array.isArray(value)) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be an array`
    );
  }

  if (options?.minLength !== undefined && value.length < options.minLength) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must have at least ${options.minLength} items`
    );
  }

  if (options?.itemValidator) {
    value.forEach((item, index) => {
      try {
        options.itemValidator!(item, index);
      } catch (error) {
        if (error instanceof KnowledgeError) {
          throw new KnowledgeError(
            error.code,
            `${fieldName}[${index}]: ${error.message}`
          );
        }
        throw error;
      }
    });
  }
}

/**
 * Validate enum value
 */
export function validateEnum<T extends string>(
  value: any,
  fieldName: string,
  allowedValues: readonly T[]
): void {
  if (!allowedValues.includes(value)) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be one of: ${allowedValues.join(', ')}`
    );
  }
}

/**
 * Validate number field
 */
export function validateNumber(
  value: any,
  fieldName: string,
  options?: { min?: number; max?: number; integer?: boolean }
): void {
  if (typeof value !== 'number' || isNaN(value)) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be a valid number`
    );
  }

  if (options?.integer && !Number.isInteger(value)) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be an integer`
    );
  }

  if (options?.min !== undefined && value < options.min) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be at least ${options.min}`
    );
  }

  if (options?.max !== undefined && value > options.max) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be at most ${options.max}`
    );
  }
}

/**
 * Validate UUID format
 */
export function validateUUID(value: any, fieldName: string): void {
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  validateString(value, fieldName, { pattern: uuidPattern });
}

/**
 * Validate ISO 8601 date string
 */
export function validateISODate(value: any, fieldName: string): void {
  validateString(value, fieldName);
  const date = new Date(value);
  if (isNaN(date.getTime())) {
    throw new KnowledgeError(
      ErrorCode.INVALID_INPUT,
      `Field '${fieldName}' must be a valid ISO 8601 date string`
    );
  }
}
