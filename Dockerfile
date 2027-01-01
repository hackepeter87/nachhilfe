FROM node:24.24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS build

WORKDIR /app
RUN apk upgrade --no-cache
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

FROM nginx/nginx-unprivileged:1.30.9-alpine@sha256:b9d79d7aac95e04034fa9db151ec63d82bf3f9dd5fdeca24407901e1e9ff8509 AS runtime

ARG OCI_VERSION=dev
ARG OCI_REVISION=unknown
ARG OCI_CREATED=unknown

USER root
RUN apk upgrade --no-cache

LABEL org.opencontainers.image.title="Mathe-Reise" \
      org.opencontainers.image.description="Offline-fähige Mathematik-Förderapp für die dritte Klasse" \
      org.opencontainers.image.source="https://github.com/hackepeter87/nachhilfe" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="${OCI_VERSION}" \
      org.opencontainers.image.revision="${OCI_REVISION}" \
      org.opencontainers.image.created="${OCI_CREATED}"

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build --chown=101:101 /app/dist /usr/share/nginx/html

USER 101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["wget", "-qO-", "http://127.0.0.1:8080/healthz"]
