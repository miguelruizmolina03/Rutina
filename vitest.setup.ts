import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { resetVariantChoices } from './src/state/variantChoice';

afterEach(() => {
  cleanup();
  resetVariantChoices();
  localStorage.clear();
});
