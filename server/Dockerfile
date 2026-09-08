FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --force

COPY . .

EXPOSE 8080

CMD ["/bin/sh", "-c", "npm run db:push:force && npm run dev"]
