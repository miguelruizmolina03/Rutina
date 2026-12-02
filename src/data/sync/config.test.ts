import { describe, expect, it } from 'vitest';
import { readCloudConfig } from './config';

const key = 'sb_publishable_x';

describe('readCloudConfig', () => {
  it('sin variables no hay nube', () => {
    expect(readCloudConfig({})).toBeNull();
    expect(readCloudConfig({ VITE_SUPABASE_URL: 'https://a.supabase.co' })).toBeNull();
  });

  it('se queda solo con el dominio aunque se copie con ruta', () => {
    for (const url of ['https://a.supabase.co', 'https://a.supabase.co/', ' https://a.supabase.co/rest/v1/ ', 'https://a.supabase.co/auth/v1']) {
      expect(readCloudConfig({ VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key })).toEqual({ url: 'https://a.supabase.co', key });
    }
  });

  it('rechaza lo que no es https', () => {
    expect(readCloudConfig({ VITE_SUPABASE_URL: 'http://a.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: key })).toBeNull();
    expect(readCloudConfig({ VITE_SUPABASE_URL: 'a.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: key })).toBeNull();
  });
});
