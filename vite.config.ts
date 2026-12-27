import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { validateReports } from './scripts/validate-reports.mjs';

function validateQualityReportsPlugin() {
  return {
    name: 'validate-quality-reports',
    buildStart() {
      validateReports();
    },
  };
}

export default defineConfig({
  plugins: [react(), validateQualityReportsPlugin()],
  assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.hdr'],
  build: {
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei'],
          postfx: ['@react-three/postprocessing', 'postprocessing'],
          gsap: ['gsap'],
        },
      },
    },
  },
});
