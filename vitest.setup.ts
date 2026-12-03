import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { resetVariantChoices } from './src/state/variantChoice';
import { resetDayPlans } from './src/state/dayPlans';

afterEach(() => {
  cleanup();
  resetVariantChoices();
  resetDayPlans();
  localStorage.clear();
});
