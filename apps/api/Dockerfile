# i dont know dockerfile syntax , but this is a dockerfile for the api app in a monorepo

# --- Stage 1: Build ---
FROM node:24-alpine AS builder
WORKDIR /app

# Copy dependency files first so Docker can cache npm ci.
COPY apps/api/package*.json ./
RUN npm ci

# Copy the source files and compile TypeScript to dist/.
COPY apps/api/tsconfig.json ./
COPY apps/api/src ./src
RUN npm run build

# --- Stage 2: Production image ---
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

# Install only production dependencies (no tsx or TypeScript).
COPY apps/api/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy only the compiled JavaScript and migration files.
COPY --from=builder /app/dist ./dist
COPY apps/api/migrations ./migrations

# Run as the built-in node user, not as root.
USER node

EXPOSE 3000
CMD ["npm", "start"]