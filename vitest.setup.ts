import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { resetVariantChoices } from './src/state/variantChoice';
import { resetFreeDay } from './src/state/freeDay';
import { resetDayEdits } from './src/state/dayEdits';

afterEach(() => {
  cleanup();
  resetVariantChoices();
  resetFreeDay();
  resetDayEdits();
  localStorage.clear();
});
