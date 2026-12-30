# The server and the page. It has no npm packages.
FROM node:24.20.0-slim@sha256:ba849c60be29959425b8734d57b8b4b7d56f98edd9504c9af091d5281095a71e
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 DATA_DIR=/data
COPY LICENSE package.json server.mjs ./
COPY scripts/backup.mjs ./scripts/
COPY web ./web
RUN install -d -o node -g node -m 700 /data
USER node
VOLUME /data
EXPOSE 8080
CMD ["node", "server.mjs"]
