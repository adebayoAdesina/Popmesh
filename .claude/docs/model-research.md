# Model research

The current plan uses no AI models. This is kept in case AI generation is added later.

Read from official pages on 2026-12-29. Nothing here has been run yet. Recheck before relying on it.

## Models

| Model | Job | Official requirement | Download | Access | Licence |
|---|---|---|---|---|---|
| SAM 3.1 | select | CUDA 12.6+ GPU, Python 3.12+; video memory not stated | 3.5 GB | Hugging Face, manual approval | SAM License |
| SAM 3D Objects | 3D | 64-bit Linux, NVIDIA GPU with 32 GB+ | 13.2 GB | Hugging Face, manual approval | SAM License |
| MobileSAM | select | runs on CPU; authors report about 3 s on a Mac i5 | 41 MB | open | Apache-2.0 (repository) |
| SAM 2.1 | select | GPU install documented; WSL advised on Windows | not checked | open | Apache-2.0 |
| Stable Fast 3D | 3D | about 6 GB video memory; CPU fallback; Windows experimental | 4.0 GB | Hugging Face, automatic approval | Stability AI Community |
| TripoSR | 3D | about 6 GB video memory; CPU support not stated | 1.7 GB | open | MIT |
| TRELLIS image-large | 3D | NVIDIA GPU with 16 GB+; tested on Linux only | 3.3 GB | open | MIT, some submodules differ |

Sizes are repository totals and exclude Python packages.

## Notes

- **SAM 3D Objects output:** the README only shows Gaussian splat export, but the pipeline source has a GLB
  path with texture baking (`with_texture_baking`). The bundled `notebook/inference.py` turns baking off.
- **SAM 3 clicks:** the Hugging Face SAM 3 page documents positive (1) and negative (0) points through
  `Sam3TrackerModel`. SAM 3.1 has no Transformers integration, and its changes are mainly for video tracking.
  Its single-image click API is unconfirmed.
- **SAM License:** royalty-free, and allows use, changes and redistribution under the same terms. Bans military,
  nuclear, espionage and weapons uses. It does not say whether an app that calls the model may use another licence.
- **Stability AI Community License:** free below US$1M annual revenue; commercial use requires registration.
- Do not put weights in this repository. Users should download them from the source and accept the terms themselves.

## Sources

- https://github.com/facebookresearch/sam3
- https://github.com/facebookresearch/sam-3d-objects (`doc/setup.md`, `LICENSE`)
- https://github.com/ChaoningZhang/MobileSAM
- https://github.com/facebookresearch/sam2
- https://github.com/Stability-AI/stable-fast-3d
- https://github.com/VAST-AI-Research/TripoSR
- https://github.com/microsoft/TRELLIS
