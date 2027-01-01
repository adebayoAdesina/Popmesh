# Brief: picture to 3D cutouts

This replaced the AI plan below on 2026-12-29.

Build a browser-only app with React, TypeScript and three.js. Upload a picture, outline several objects, give each a
thickness, preview them in 3D and download each as a textured GLB. No AI models, no backend, no paid services.

Requested stack: Vite, React, React Router DOM, Yup, Formik, Tailwind, shadcn, Iconify, and Redux Toolkit if needed.

1. One object from upload to download. Built.
2. Back and edge of a cutout: mirrored, plain colour or another picture, with move, scale and rotate, plus size. Built.
3. Box shape with six sides and four-corner marking. Built.
4. Several objects, each downloaded separately. Built.

---

# Earlier plan, not in use: picture and video to 3D with AI models

## Goal

Build a web app where I upload a picture (later a video), click an object, and get that object as a 3D model that games can use. All AI models run locally. Do not call any paid or hosted AI API.

## Before writing code

1. Check my operating system, GPU, video memory and free disk space.
2. Read the current official setup pages and licences for SAM 3.1 and SAM 3D Objects. Tell me if my machine cannot run them, and propose a smaller model or a rented GPU. Wait for my decision.
3. Tell me which downloads need my approval or a Hugging Face account.

## Stack

- Frontend: React, TypeScript, Vite and three.js.
- Backend: Python with FastAPI, one GPU job at a time.
- Models: SAM 3.1 for selecting objects, SAM 3D Objects for making the 3D model.
- Mesh cleanup: Blender run from a script.
- Storage: local folders. No login and no database in the first version.
- No .NET for now.

## Phase 1: picture to 3D

1. Upload a JPG or PNG.
2. Click an object, see its mask, and add or remove points to correct it.
3. Select several objects and keep each one separate.
4. Generate a 3D model for each selected object, showing progress and clear errors.
5. Preview each model: rotate, zoom, hide and rename.
6. Clean the mesh: remove loose pieces, fill small holes, reduce polygons to a target I choose, keep textures.
7. Download one object or all of them as GLB.

Done when: a photo with three objects gives three separate GLB files that open with textures in Blender and in a game engine.

## Phase 2: video

Upload a short clip, extract frames with FFmpeg, let me pick a clear frame, track the selected object, and generate its model from the best frame. Done when this works on a 10-second clip.

## Phase 3: better accuracy from many views

For still objects filmed from several angles, add photogrammetry (COLMAP or Meshroom) as a second option and compare the results with Phase 1.

## Not in scope yet

Animation, rigging, moving people, user accounts and cloud hosting.

## How to work

- First prove the model pipeline with a command-line script, then build the interface.
- Finish and test one phase before starting the next. Show me the result and wait.
- Keep each model behind its own module so it can be swapped.
- Write a README with exact setup and run commands.
- Say plainly when something fails or has not been tested.
