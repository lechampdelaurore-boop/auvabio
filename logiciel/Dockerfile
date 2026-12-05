# Image du Cageot : portable chez tout hébergeur qui accepte un conteneur (D-047).
FROM node:22-alpine AS construction
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=construction /app/build ./build
COPY --from=construction /app/package.json ./
COPY --from=construction /app/node_modules ./node_modules
COPY --from=construction /app/scripts ./scripts
COPY --from=construction /app/migrations ./migrations
USER node
EXPOSE 3000
# Migrations d'abord (sans effet si la base est à jour), puis le serveur. DATABASE_URL est fournie par l'hébergeur.
CMD ["sh", "-c", "node scripts/migrations.js && exec node build"]
