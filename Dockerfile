# =============================================================================
# STAGE 1: Build Stage
# =============================================================================
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps || npm install --legacy-peer-deps

COPY . .

ARG VITE_API_BASE_URL
ARG VITE_GOOGLE_CLIENT_ID
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID}
ENV NODE_ENV=production

RUN npm run build


# =============================================================================
# STAGE 2: Production Stage (Node server instead of Nginx)
# =============================================================================
FROM node:20-alpine AS production

WORKDIR /app

# Install a tiny static server
RUN npm install -g serve

# Copy build output
COPY --from=builder /app/dist ./dist

# Use non-root user
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup && \
    chown -R appuser:appgroup /app

USER appuser

# Expose port
EXPOSE 6710

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:6710/ || exit 1

# Start server
CMD ["serve", "-s", "dist", "-l", "6710"]
