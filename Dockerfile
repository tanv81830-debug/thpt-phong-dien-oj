FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive
ENV TZ=Asia/Ho_Chi_Minh
ENV NODE_ENV=production
ENV PORT=7860

RUN apt-get update && apt-get install -y --no-install-recommends \
    g++ \
    python3 \
    fp-compiler \
    util-linux \
    ca-certificates \
    tzdata \
    && useradd -r -M -s /usr/sbin/nologin judge_runner \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY backend ./backend
COPY dist ./dist
COPY .env.example ./.env.example

# Grant write permissions so both root (VPS/Render) and non-root UID 1000 (Hugging Face Spaces) work seamlessly
RUN mkdir -p /app/data /app/backups /app/uploads /app/tmp_judge \
    && chmod -R 777 /app/data /app/backups /app/uploads /app/tmp_judge

EXPOSE 7860

CMD ["node", "backend/server.js"]
