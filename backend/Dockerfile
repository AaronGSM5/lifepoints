# Ein gemeinsames Image für das ganze Backend: api, worker und migrate sind nur unterschiedliche Startbefehle.

FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
ARG NPM_CONFIG_STRICT_SSL=true
RUN npm_config_strict_ssl=${NPM_CONFIG_STRICT_SSL} npm ci

# Lokale Entwicklung (docker compose): Quellcode wird eingebunden, tsx lädt bei Änderungen neu
FROM deps AS dev
ENV NODE_ENV=development
COPY . .
EXPOSE 6767
CMD ["npm", "run", "dev:api"]

FROM deps AS build
COPY . .
RUN npm run build

# Nur Laufzeit-Abhängigkeiten (eigene Stufe, damit der Layer unabhängig vom Quellcode gecacht wird)
FROM node:22-slim AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Schlankes Laufzeit-Image für Produktion
FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/drizzle ./drizzle
COPY --from=build --chown=node:node /app/seed ./seed
USER node
EXPOSE 6767
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||6767)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main/api.js"]
