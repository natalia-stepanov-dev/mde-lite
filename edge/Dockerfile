FROM node:24.22.3-trixie-slim@sha256:4d00acb4bcc42c454c4eb801526f7ad7f772ea3bd4fd168c5cc2e384abcbb9d4

WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --ignore-scripts

COPY settings.js ./
COPY src ./src

USER node

CMD ["node", "node_modules/node-red/red.js", "--userDir", "/data", "--settings", "/app/settings.js"]
