# NUR FÜR DIE LOKALE ENTWICKLUNG (docker-compose.dev.yml im Projekt-Root).
# Startet den Expo-Dev-Server; kein Build für Stores oder Produktion.

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=development
ENV EXPO_NO_TELEMETRY=1

COPY package.json package-lock.json ./
ARG NPM_CONFIG_STRICT_SSL=true
RUN npm_config_strict_ssl=${NPM_CONFIG_STRICT_SSL} npm ci

COPY . .

EXPOSE 8081
CMD ["sh", "-c", "echo '>>> LifePoints App – DEVELOPMENT (nicht für Produktion) <<<' && npx expo start --port 8081"]
