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
USER node
EXPOSE 3000
CMD ["node", "build"]
