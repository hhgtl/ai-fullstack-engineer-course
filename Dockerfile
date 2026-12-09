# Build stage: installs all dependencies (TypeScript is a devDependency) and compiles src/ into dist/.
FROM node:24-alpine AS build
WORKDIR /app
RUN npm install -g pnpm@10

# Dependencies are copied first so this layer is cached until the lockfile changes.
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src ./src
RUN pnpm build && pnpm prune --prod

# Runtime stage: only compiled code and production dependencies.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

USER node
EXPOSE 3000

# Run node directly (not via pnpm) so SIGTERM from `docker stop` reaches the app's shutdown handler.
# Environment variables come from `docker run --env-file .env`, not from a file inside the image.
CMD ["node", "dist/index.js"]
