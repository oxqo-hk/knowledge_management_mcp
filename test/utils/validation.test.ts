import {
  validateRequired,
  validateString,
  validateArray,
  validateEnum,
  validateNumber,
  validateUUID,
  validateISODate
} from '../../src/utils/validation.js';
import { KnowledgeError, ErrorCode } from '../../src/types/index.js';

describe('Validation Utilities', () => {
  describe('validateRequired', () => {
    test('should pass when all required fields are present', () => {
      const obj = { field1: 'value', field2: 'value' };
      expect(() => {
        validateRequired(obj, ['field1', 'field2'], 'test');
      }).not.toThrow();
    });

    test('should throw when a required field is missing', () => {
      const obj = { field1: 'value' };
      expect(() => {
        validateRequired(obj, ['field1', 'field2'], 'test');
      }).toThrow(KnowledgeError);
    });

    test('should throw when a required field is null', () => {
      const obj = { field1: null };
      expect(() => {
        validateRequired(obj, ['field1'], 'test');
      }).toThrow(KnowledgeError);
    });
  });

  describe('validateString', () => {
    test('should pass for valid string', () => {
      expect(() => {
        validateString('hello', 'field');
      }).not.toThrow();
    });

    test('should throw for non-string', () => {
      expect(() => {
        validateString(123, 'field');
      }).toThrow(KnowledgeError);
    });

    test('should validate minLength', () => {
      expect(() => {
        validateString('hi', 'field', { minLength: 5 });
      }).toThrow(KnowledgeError);

      expect(() => {
        validateString('hello', 'field', { minLength: 5 });
      }).not.toThrow();
    });

    test('should validate maxLength', () => {
      expect(() => {
        validateString('hello world', 'field', { maxLength: 5 });
      }).toThrow(KnowledgeError);

      expect(() => {
        validateString('hello', 'field', { maxLength: 5 });
      }).not.toThrow();
    });

    test('should validate pattern', () => {
      const pattern = /^[a-z]+$/;

      expect(() => {
        validateString('hello', 'field', { pattern });
      }).not.toThrow();

      expect(() => {
        validateString('Hello123', 'field', { pattern });
      }).toThrow(KnowledgeError);
    });
  });

  describe('validateArray', () => {
    test('should pass for valid array', () => {
      expect(() => {
        validateArray(['a', 'b'], 'field');
      }).not.toThrow();
    });

    test('should throw for non-array', () => {
      expect(() => {
        validateArray('not an array', 'field');
      }).toThrow(KnowledgeError);
    });

    test('should validate minLength', () => {
      expect(() => {
        validateArray(['a'], 'field', { minLength: 2 });
      }).toThrow(KnowledgeError);

      expect(() => {
        validateArray(['a', 'b'], 'field', { minLength: 2 });
      }).not.toThrow();
    });

    test('should validate items', () => {
      const itemValidator = (item: any) => {
        if (typeof item !== 'string') {
          throw new KnowledgeError(ErrorCode.INVALID_INPUT, 'Item must be string');
        }
      };

      expect(() => {
        validateArray(['a', 'b'], 'field', { itemValidator });
      }).not.toThrow();

      expect(() => {
        validateArray(['a', 123], 'field', { itemValidator });
      }).toThrow(KnowledgeError);
    });
  });

  describe('validateEnum', () => {
    test('should pass for valid enum value', () => {
      expect(() => {
        validateEnum('option1', 'field', ['option1', 'option2'] as const);
      }).not.toThrow();
    });

    test('should throw for invalid enum value', () => {
      expect(() => {
        validateEnum('option3', 'field', ['option1', 'option2'] as const);
      }).toThrow(KnowledgeError);
    });
  });

  describe('validateNumber', () => {
    test('should pass for valid number', () => {
      expect(() => {
        validateNumber(42, 'field');
      }).not.toThrow();
    });

    test('should throw for non-number', () => {
      expect(() => {
        validateNumber('42', 'field');
      }).toThrow(KnowledgeError);
    });

    test('should throw for NaN', () => {
      expect(() => {
        validateNumber(NaN, 'field');
      }).toThrow(KnowledgeError);
    });

    test('should validate integer', () => {
      expect(() => {
        validateNumber(3.14, 'field', { integer: true });
      }).toThrow(KnowledgeError);

      expect(() => {
        validateNumber(42, 'field', { integer: true });
      }).not.toThrow();
    });

    test('should validate min', () => {
      expect(() => {
        validateNumber(5, 'field', { min: 10 });
      }).toThrow(KnowledgeError);

      expect(() => {
        validateNumber(10, 'field', { min: 10 });
      }).not.toThrow();
    });

    test('should validate max', () => {
      expect(() => {
        validateNumber(15, 'field', { max: 10 });
      }).toThrow(KnowledgeError);

      expect(() => {
        validateNumber(10, 'field', { max: 10 });
      }).not.toThrow();
    });
  });

  describe('validateUUID', () => {
    test('should pass for valid UUID', () => {
      expect(() => {
        validateUUID('550e8400-e29b-41d4-a716-446655440000', 'field');
      }).not.toThrow();
    });

    test('should throw for invalid UUID format', () => {
      expect(() => {
        validateUUID('not-a-uuid', 'field');
      }).toThrow(KnowledgeError);
    });

    test('should throw for non-string', () => {
      expect(() => {
        validateUUID(123, 'field');
      }).toThrow(KnowledgeError);
    });
  });

  describe('validateISODate', () => {
    test('should pass for valid ISO date', () => {
      expect(() => {
        validateISODate('2025-10-27T12:00:00Z', 'field');
      }).not.toThrow();
    });

    test('should throw for invalid date format', () => {
      expect(() => {
        validateISODate('not-a-date', 'field');
      }).toThrow(KnowledgeError);
    });

    test('should throw for non-string', () => {
      expect(() => {
        validateISODate(123, 'field');
      }).toThrow(KnowledgeError);
    });
  });
});
