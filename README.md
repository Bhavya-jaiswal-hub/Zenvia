# ZENVIA — 3D Water Bottle Experience

Interactive photorealistic 3D product showcase for **ZENVIA 1 Litre Packaged Drinking Water**, built with React, TypeScript, Three.js, React Three Fiber, Drei, and GSAP.

## Project Structure

```text
zenvia-3d-experience/
├── assets/
│   ├── reference/          # Original bottle, cap, and logo reference images
│   └── models/             # Reserved for exported GLB models
├── public/
│   ├── textures/           # Optimized front & back bottle label textures
│   └── zenvia-badge.png    # Lightweight ZENVIA emblem for preloader & favicon
├── src/
│   ├── components/
│   │   ├── animation/      # 4.5s GSAP opening, splash & reattachment timeline
│   │   ├── bottle/         # Modular bottle body, sky-blue cap, labels & dimensions
│   │   ├── effects/        # Lightweight instanced water splash & droplets
│   │   └── preview/        # Studio lighting, environments & 360° camera rig
│   ├── styles/
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

## Run Locally

```bash
npm install
npm run dev
```

Build production bundle:

```bash
npm run build
```

## Push to GitHub

```bash
git init
git add .
git commit -m "Initial ZENVIA 3D bottle experience"
git branch -M main
git remote add origin https://github.com/<your-username>/zenvia-3d-experience.git
git push -u origin main
```

## Deploy to Vercel

1. Import the GitHub repository in **https://vercel.com/new** (Framework Preset: **Vite**).
2. Or deploy directly via CLI:

```bash
npx vercel --prod
```
