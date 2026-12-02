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
# EXPO_OFFLINE=true startet Expo mit --offline (gesteuert über .env im Projekt-Root)
CMD ["sh", "-c", "echo '>>> LifePoints App – DEVELOPMENT (nicht für Produktion) <<<' && if [ \"$EXPO_OFFLINE\" = true ]; then echo 'Expo startet offline'; exec npx expo start --port 8081 --offline; else exec npx expo start --port 8081; fi"]
