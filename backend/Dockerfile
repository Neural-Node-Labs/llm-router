FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY src ./src

ENV NODE_ENV=production
ENV PORT=4000

EXPOSE 4000

# SQLite database lives here - mount a volume to persist it across container restarts
VOLUME ["/app/data"]

CMD ["node", "--no-warnings", "src/server.js"]
