# Render worker image (Node.js + FFmpeg + fonts).
#
# Build from the REPO ROOT (the worker reuses files from src/lib and config):
#   docker build -f worker/Dockerfile -t render-worker .
# Run (settings in worker/.env, see worker/.env.example):
#   docker run --rm --env-file worker/.env render-worker
# Test render without any keys (files appear in ./worker/out):
#   docker run --rm -v "$PWD/worker/out:/out" -e SAMPLE_OUT_DIR=/out render-worker node dist/sample.cjs

# ---------- 1. build: bundle the TypeScript into dist/ ----------
FROM node:22-bookworm-slim AS build
WORKDIR /repo
COPY worker/package.json worker/package-lock.json worker/
RUN cd worker && npm ci --no-audit --no-fund
COPY tsconfig.json ./
COPY config ./config
COPY src/lib ./src/lib
COPY worker ./worker
RUN cd worker && npm run build

# ---------- 2. run: FFmpeg + the bundle + its assets (no node_modules needed) ----------
FROM node:22-bookworm-slim
# ffmpeg: the edit (libx264, libass captions). The caption fonts (Noto Sans, Noto Sans
# Devanagari for Hindi, the brand-kit fonts) and emoji pictures come from worker/assets: the
# same files as on any computer. fontconfig: libass needs it to load fonts.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg fontconfig ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    TEMP_DIR=/tmp
WORKDIR /app
COPY --from=build /repo/worker/dist ./dist
COPY --from=build /repo/worker/assets ./assets
USER node
CMD ["node", "--enable-source-maps", "dist/index.cjs"]
