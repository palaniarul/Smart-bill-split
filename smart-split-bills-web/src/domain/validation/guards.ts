/**
 * Pure foundational domain type guards (zero financial calculation engines in M1).
 * Split algorithms, balance computation, and settlement solvers belong to M3–M5.
 */

import { MAX_AMOUNT_MINOR, MIN_AMOUNT_MINOR } from '../entities/types';

const LOCAL_DATE_REGEX = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;
const CURRENCY_CODE_REGEX = /^[A-Z]{3}$/;

export function isValidMinorAmount(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= MIN_AMOUNT_MINOR &&
    value <= MAX_AMOUNT_MINOR
  );
}

export function isValidCurrencyCode(value: unknown): value is string {
  return typeof value === 'string' && CURRENCY_CODE_REGEX.test(value);
}

/**
 * Validates YYYY-MM-DD against the Gregorian calendar without UTC conversion.
 */
export function isValidLocalDateString(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = LOCAL_DATE_REGEX.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const candidate = new Date(year, month - 1, day);
  return (
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day
  );
}

export function getTodayLocalDate(): string {
  const now = new Date();
  const y = String(now.getFullYear()).padStart(4, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function assertSafeIntegerResult(value: number, context: string): number {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Safe-integer boundary exceeded during ${context}: ${value}`);
  }
  return value;
}
