FROM mcr.microsoft.com/playwright:v1.43.0-jammy

WORKDIR /app

# Copy package dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application files
COPY . .

ENV PORT=4001
ENV NODE_ENV=production

EXPOSE 4001

CMD ["node", "server/index.js"]
