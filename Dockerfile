FROM node:20-alpine

WORKDIR /app

# Copy application source (zero npm dependencies)
COPY package.json manifest.webmanifest index.html admin.html ./
COPY css ./css
COPY js ./js
COPY assets ./assets
COPY server ./server

# Create writable data directory for non-root user
RUN mkdir -p /app/data/shares /app/data/cms-frames && chown -R node:node /app/data

USER node

ENV NODE_ENV=production
ENV PORT=8766
ENV HOST=0.0.0.0

EXPOSE 8766

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/api/health >/dev/null 2>&1 || exit 1

CMD ["node", "server/server.mjs"]
