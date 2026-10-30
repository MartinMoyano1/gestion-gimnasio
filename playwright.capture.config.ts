import { defineConfig } from '@playwright/test'
import base from './playwright.config'

// Misma config que los E2E, pero solo corre las capturas (archivo `capture-ui.ts`, que no coincide con *.spec.ts).
export default defineConfig({
  ...base,
  testMatch: /capture-ui\.ts$/,
  timeout: 120_000,
})
