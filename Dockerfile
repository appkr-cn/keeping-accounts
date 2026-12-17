# 抖音云服务 laishangyibi 后端镜像（只提供 /api，不打包 H5 前端）
FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8000

COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev --registry=https://registry.npmmirror.com

COPY server ./server

EXPOSE 8000
CMD ["node", "server/src/index.js"]