FROM node:26.15.1-bookworm-slim AS node

# The Expo web export, served under /app.
FROM node AS app
ENV EXPO_NO_TELEMETRY=1
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY App.tsx app.config.js app.json metro.config.js tsconfig.json workbox-config.js ./
COPY @types ./@types
COPY assets ./assets
COPY public ./public
COPY scripts ./scripts
COPY src ./src
ARG RELEASE_BUILD=false
RUN npm run build-web

# The landing page at the root. The built-page checks gate the image.
FROM node AS landing
ENV ASTRO_TELEMETRY_DISABLED=1
WORKDIR /app/landing
COPY landing/package.json landing/package-lock.json ./
RUN npm ci
# sync-assets copies the icons from ../assets.
COPY assets/icon.png assets/icon-transparent.png /app/assets/
COPY landing ./
RUN npm run check && npm run build && npm test

FROM nginx:1.31.11

RUN chown nginx:nginx /etc/nginx -R && \
    chown nginx:nginx /var/cache/nginx -R && \
    touch /var/run/nginx.pid && \
    chown nginx:nginx /var/run/nginx.pid 

USER nginx

ENV NGINX_ENVSUBST_TEMPLATE_SUFFIX=.conf
ENV NGINX_ENVSUBST_OUTPUT_DIR=/etc/nginx
ENV DEBUG_MODE=false
ENV LANDING_ENABLED=false
COPY nginx/nginx.conf /etc/nginx/templates/nginx.conf.conf

COPY --from=landing /app/landing/dist /usr/share/nginx/html
COPY --from=app /app/dist /usr/share/nginx/html/app
COPY nginx/root /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=30s --start-interval=1s \
  CMD curl -sf -o /dev/null http://127.0.0.1:8081/ || exit 1
CMD ["nginx","-g","daemon off;"]
