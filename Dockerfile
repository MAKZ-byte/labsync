# ---------------------------------------------------------------
# LabSync - production image (static React build served by Nginx)
# No database / backend is needed: the app uses its built-in mock data.
# ---------------------------------------------------------------

# ---- Stage 1: build the React app with Vite ----
FROM node:22-slim AS build
WORKDIR /app

# Install dependencies first (cached unless package files change)
COPY package.json package-lock.json ./
RUN npm ci

# Copy the project and create the production build in /app/dist
COPY . .
RUN npm run build

# ---- Stage 2: serve the static files with Nginx ----
FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
# (the nginx base image already starts nginx automatically)
