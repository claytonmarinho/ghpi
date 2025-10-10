// Simple test to verify Jest is working with TypeScript
import { describe, expect, test } from '@jest/globals';

describe('Simple Test Suite', () => {
  test('should pass basic test', () => {
    expect(1 + 1).toBe(2);
  });

  test('should handle string operations', () => {
    const str = 'Hello World';
    expect(str.toLowerCase()).toBe('hello world');
  });

  test('should handle array operations', () => {
    const arr = [1, 2, 3];
    expect(arr.length).toBe(3);
    expect(arr.includes(2)).toBe(true);
  });

  test('should handle object operations', () => {
    const obj = { name: 'test', value: 42 };
    expect(obj.name).toBe('test');
    expect(obj.value).toBe(42);
  });

  test('should handle TypeScript types', () => {
    interface TestInterface {
      id: number;
      name: string;
      active: boolean;
    }

    const testObj: TestInterface = {
      id: 1,
      name: 'test',
      active: true,
    };

    expect(testObj.id).toBe(1);
    expect(testObj.name).toBe('test');
    expect(testObj.active).toBe(true);
  });
});
