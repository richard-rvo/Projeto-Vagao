/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // caminhos relativos: funciona em richard-rvo.github.io/Projeto-Vagao/ (rotas ficam no #)
  base: './',
  // Porta fixa: os dados ficam no localStorage da origem; trocar de porta pareceria perda de dados.
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    testTimeout: 10000,
  },
})
