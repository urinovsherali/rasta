FROM node:22-slim
WORKDIR /app
COPY server.mjs shared.mjs app.mjs index.html ./
RUN mkdir /data && chown node /data
USER node
ENV DATA=/data PORT=3000
CMD ["node","--no-warnings","server.mjs"]
