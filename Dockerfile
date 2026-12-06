# 网页版静态站点：构建阶段用 Node 打包，运行阶段只要 nginx
FROM node:22-alpine AS build
WORKDIR /src
# 国内服务器直连 npmjs 很慢，默认走镜像（构建时可用 --build-arg 覆盖）
ARG NPM_REGISTRY=https://registry.npmmirror.com
COPY package.json pnpm-lock.yaml ./
RUN npm i -g pnpm@10 --registry=${NPM_REGISTRY} \
    && pnpm config set registry ${NPM_REGISTRY} \
    && pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM nginx:1.27-alpine
ENV TZ=Asia/Shanghai
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html/m
EXPOSE 80
