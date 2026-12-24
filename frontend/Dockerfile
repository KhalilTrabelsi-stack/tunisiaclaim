# TunisiaClaim frontend — build Angular SSR puis runtime Node/Express
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# URL backend vue par le SSR Node au runtime (prerender inclus) — injectée au build par compose/CI
ARG SSR_API_URL=http://localhost:8080/api/v1
RUN sed -i "s|http://localhost:8080/api/v1|${SSR_API_URL}|g" src/environments/environment.prod.ts \
    && npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist/frontend ./dist/frontend
EXPOSE 4000
USER node
CMD ["node", "dist/frontend/server/server.mjs"]
