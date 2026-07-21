# Build context is the repo root (see railway.json: build.context = ".")
FROM node:20-alpine

WORKDIR /app

COPY backend/package*.json ./
RUN npm install --omit=dev

COPY backend/ ./

ENV NODE_ENV=production
EXPOSE 3001

CMD ["node", "server.js"]
