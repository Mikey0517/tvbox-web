# tvbox-web

Migkey 的 TVBox 网页版客户端：React 18 + TypeScript + Vite，UI/逻辑复刻 Android TV App（[tvbox-tv](https://github.com/Mikey0517/tvbox-tv)）。
数据全部来自自建聚合后端 [tvbox-server](https://github.com/Mikey0517/tvbox-server)，由它托管在 **/m/** 下：

    https://tvbox.mikeyxu.top:8443/m/

## 功能

- **首页**：站点名 + 时钟、分类胶囊条（带漏斗的分类可筛选）、地区/年代/排序筛选行、
  6 列海报网格（窄屏 3 列）滚动加载、最近观看（带「上次看到第 N 集」绿条）
- **搜索**：三栏（历史 / 输入 + 功能键 + 屏幕键盘 / 热搜·建议），
  输入纯字母走片名拼音首字母补全（`MHLS` → 猫和老鼠），结果页按站点分 chip，搜不到给空状态
- **详情**：16:9 静音预览（续播）、片名/演员/简介/收藏，
  「线路 / 选集 / 站点」三行都是 label + chip 同行排列
- **播放**：hls.js 全屏播放，菜单键 `m` 唤出、5 秒无操作自动隐藏，
  进度条可拖拽可聚焦，`←/→` 立即快退/快进且长按加速（10s→30s→1m→3m→10m），
  按「归一化片名 + 集序号」记忆进度（换源通用，看完清空）

## 开发

需要 Node 20+ 与 pnpm（本机用 nvm 里的 node 24 / pnpm 10）：

    export PATH="$HOME/.nvm/versions/node/v24.10.0/bin:$PATH"
    pnpm install
    pnpm exec tsc --noEmit -p tsconfig.json
    pnpm dev          # http://localhost:5173/m/ ，/api 已代理到线上后端（见 vite.config.ts）

## 构建与发布

    pnpm build        # 产物 dist/，index.html 里资源路径已带 /m/ 前缀

`dist/` 已提交进本仓库，服务器上不需要 Node。发布到线上后端（tvbox-server 仓库托管静态资源）：

    # 1) 把产物同步进后端仓库
    rsync -a --delete ./dist/ ../tvbox-server/src/main/resources/static/m/
    # 2) 提交后端并部署（服务器上）
    cd ../tvbox-server && git add -A && git commit -m "build(web): 同步网页版产物" && git push
    ssh <server> 'cd /path/tvbox-server && git pull --ff-only && ./scripts/deploy.sh'

## 依赖的后端接口

| 接口 | 用途 |
|---|---|
| `GET /api/cms?ac=videolist&pg=&t=&year=&area=&by=` | 列表 / 分类 / 筛选 |
| `GET /api/cms?ac=detail&wd=` / `?ids=` | 搜索 / 详情（含 `vod_play_from`、`vod_play_url`） |
| `GET /api/cms/filters?t=<cat>` | 筛选维度（地区/年代/排序） |
| `GET /api/cms/hot`、`GET /api/cms/names` | 热搜词、片名清单（拼音补全） |
| `GET /api/play/resolve?u=<base64url>` | 换取 `/api/play/hls/<token>/index.m3u8`，由服务端代理 m3u8 与分片并补 UA/Referer |

## 已知限制

- 没有扫码推送、没有 EXO/硬解切换/字幕/音轨/视轨/片头片尾标记（浏览器端只做 hls.js 能做的）
- 海报图不能带 Referer，强校验图床的封面会退化成首字占位块
- 加固 spider 源搜不出结果（Android 端的 DEX spider 运行时浏览器没有），只有自建聚合源可用

## Docker 部署（和 tvbox-server 一致的形态）

镜像 = 构建阶段（node 打包）+ 运行阶段（nginx 静态站点），容器挂到外部网络 `edge`，
公网 https 仍由 edge 反代终结 TLS：

    cp .env.example .env            # 可选：WEB_PORT / WEB_BIND_ADDR
    docker compose up -d --build
    docker compose logs -f

容器内 nginx 提供：
- `/m/` 静态站点（hash 路由，`/m/index.html` 不缓存，`/m/assets/` 长缓存）
- `/api/` → `http://tvbox-server:8002`（关掉 proxy_buffering，播放分片是流式的）

上线还需要在 **edge 反代**里把 `/m/` 指过来（一次性，写在 tvbox-server 那台的
`~/work/nginx/conf.d/tvbox.conf`）：

    location = /m { return 302 /m/; }

    location /m/ {
        resolver 127.0.0.11 valid=10s ipv6=off;
        set $web_upstream http://tvbox-web:80;
        proxy_pass $web_upstream;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    docker exec nginx nginx -t && docker exec nginx nginx -s reload

