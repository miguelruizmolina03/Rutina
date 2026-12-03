import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { resetVariantChoices } from './src/state/variantChoice';
import { resetFreeDay } from './src/state/freeDay';

afterEach(() => {
  cleanup();
  resetVariantChoices();
  resetFreeDay();
  localStorage.clear();
});
