# Shadikabbo UI: rules for the AI editing this project

This is the front end of a live matrimonial site, running on sample data. Your edits are copied back to the real site, so design changes must not disconnect real features.

## You may edit
- `src/components/**`, `src/index.css` and other CSS, and the layout in `src/App.tsx`
- New images in `public/` and new components in `src/components/`

## Never edit
- `preview/`, `vendor/`, `handoff/`, `index.html`, `vite.config.ts`, `package.json`
- `src/main.tsx`, `src/apiAdapter.ts`, `src/auth/`, `src/pwa.ts`, `src/utils/profilePhotoUpload.ts`
- The logo files, logo colours, `BrandLogo.tsx`, and the ID card / CV in `ProfileCv.tsx`

## Always
1. Keep every import from `@workspace/api-client-react`, every `/api/...` address, and every handler, prop and form field. Restyle around them.
2. Never replace server data with hard-coded or mock data. Sample data already comes from `preview/`.
3. Add no npm packages. Available: React 19, Tailwind CSS 4, lucide-react, TanStack Query, flag-icons.
4. No Gemini API, no API keys, no backend, no Firebase.
5. Keep file names and folders. Make small edits instead of rewriting whole files.
6. Keep Bangla and English text, mobile layout, and accessibility labels working.
7. Finish with `npm run lint` and `npm run build`. Both must pass.
