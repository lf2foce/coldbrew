# Ảnh production cho coldbrew — chạy trên VPS Dokploy, không còn Vercel.
#
# ⚠ ĐIỀU QUAN TRỌNG NHẤT: `NEXT_PUBLIC_*` được NHÚNG VÀO BUNDLE LÚC `next build`
# (self-hosting.md dòng 39), KHÔNG đọc lúc chạy. Đặt chúng làm env runtime trong
# Dokploy là build ra bundle rỗng: app vẫn chạy, vẫn đăng nhập được, chỉ là mất tên
# thương hiệu và mã trợ lý — tiêu đề tab tụt về "Hộp thư" và Chat thử báo chưa cấu
# hình. Hỏng kiểu đó không có log nào báo, nên phải khai làm ARG ở đây.
#
# Trong Dokploy: điền những biến này vào phần **Build-time variables / Build Args**,
# còn nhóm runtime (APP_*, SESSION_SECRET, PHENAU_API_KEY) vào Environment thường.

# ─────────────────────────── 1. thư viện ───────────────────────────
FROM node:24-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
# `node-linker=hoisted`: BẮT BUỘC, không phải tối ưu. Mặc định pnpm dựng `node_modules`
# thành rừng symlink trỏ vào kho `.pnpm/`, mà bộ truy vết của `output: standalone` đi theo
# symlink thì chép thiếu file. Đo 08/10/2026: build XANH, ảnh xuất xong, rồi container
# chết ngay khi chạy — `Cannot find module .../@swc/helpers/esm/_interop_require_default.js`.
# Cài phẳng thì truy vết thấy file thật.
RUN printf 'node-linker=hoisted\n' > .npmrc
# Bản pnpm ghim theo lockfileVersion 9.0. Để corepack tự chọn thì một hôm pnpm ra bản
# mới là lockfile bị viết lại giữa hai lần build giống nhau.
RUN corepack enable && corepack prepare pnpm@10.18.0 --activate \
 && pnpm install --frozen-lockfile

# ─────────────────────────── 2. build ───────────────────────────
FROM node:24-alpine AS builder
RUN apk add --no-cache libc6-compat
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.18.0 --activate
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# `COPY . .` có thể đè .npmrc vừa viết ở tầng deps; đặt lại để mọi lệnh pnpm sau đây
# cùng dùng một kiểu dựng node_modules.
RUN printf 'node-linker=hoisted\n' > .npmrc

ARG NEXT_PUBLIC_AGENT_ID
ARG NEXT_PUBLIC_BRAND_NAME
ARG NEXT_PUBLIC_BRAND_ACCENT
ARG NEXT_PUBLIC_MOCK=0
ARG NEXT_PUBLIC_PHIN_SDK_URL
ARG NEXT_PUBLIC_ENABLE_CITATIONS
ARG NEXT_PUBLIC_ENABLE_DEAL_REVENUE
ARG NEXT_PUBLIC_ENABLE_INSIGHT_REPORT
ARG NEXT_PUBLIC_PUBLIC_CHAT
ARG NEXT_PUBLIC_CHAT_SUGGESTIONS
ARG NEXT_PUBLIC_CHAT_PANELS

# CỬA CHẶN. Thiếu mã trợ lý thì app dựng được nhưng vô dụng với khách, mà không
# báo lỗi ở đâu — đúng loại hỏng chỉ người dùng cuối phát hiện. Chặn ở đây để
# một lần build sai là biết ngay, không phải đợi khách phản ánh.
RUN test -n "$NEXT_PUBLIC_AGENT_ID" || { \
      echo "LỖI: thiếu build arg NEXT_PUBLIC_AGENT_ID."; \
      echo "     Nó được nhúng lúc build, đặt ở Environment runtime KHÔNG có tác dụng."; \
      echo "     Dokploy → app → Build-time variables."; exit 1; }
RUN test -n "$NEXT_PUBLIC_BRAND_NAME" || { \
      echo "LỖI: thiếu build arg NEXT_PUBLIC_BRAND_NAME (tên khách hiện trên tab + màn đăng nhập)."; \
      exit 1; }

ENV NEXT_PUBLIC_AGENT_ID=$NEXT_PUBLIC_AGENT_ID \
    NEXT_PUBLIC_BRAND_NAME=$NEXT_PUBLIC_BRAND_NAME \
    NEXT_PUBLIC_BRAND_ACCENT=$NEXT_PUBLIC_BRAND_ACCENT \
    NEXT_PUBLIC_MOCK=$NEXT_PUBLIC_MOCK \
    NEXT_PUBLIC_PHIN_SDK_URL=$NEXT_PUBLIC_PHIN_SDK_URL \
    NEXT_PUBLIC_ENABLE_CITATIONS=$NEXT_PUBLIC_ENABLE_CITATIONS \
    NEXT_PUBLIC_ENABLE_DEAL_REVENUE=$NEXT_PUBLIC_ENABLE_DEAL_REVENUE \
    NEXT_PUBLIC_ENABLE_INSIGHT_REPORT=$NEXT_PUBLIC_ENABLE_INSIGHT_REPORT \
    NEXT_PUBLIC_PUBLIC_CHAT=$NEXT_PUBLIC_PUBLIC_CHAT \
    NEXT_PUBLIC_CHAT_SUGGESTIONS=$NEXT_PUBLIC_CHAT_SUGGESTIONS \
    NEXT_PUBLIC_CHAT_PANELS=$NEXT_PUBLIC_CHAT_PANELS \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

# VPS chạy production của khách khác trên cùng máy (phenau-backend, sister3r, radar…).
# Trần heap để một lần build phình RAM không kéo theo cả máy.
ENV NODE_OPTIONS=--max-old-space-size=2048

# Chỉ đóng gói video hướng dẫn cho bản bệnh viện.
RUN if [ "$NEXT_PUBLIC_CHAT_PANELS" != "dkna" ]; then rm -rf public/dkna-demo; fi

# Chạy test + typecheck TRƯỚC khi build: ảnh không dựng được từ cây code đang đỏ.
RUN pnpm test && pnpm typecheck && pnpm build

# CỬA CHẶN: thật sự KHỞI ĐỘNG server standalone rồi gọi một trang.
#
# Vì sao cần: `next build` xanh KHÔNG chứng minh bản standalone chạy được. Hai thứ đó
# dùng hai cây node_modules khác nhau — build dùng cây đầy đủ, còn standalone dùng cây
# do bộ truy vết chép lại. Thiếu file trong cây chép chỉ lộ ra lúc `node server.js`.
# Đo 08/10/2026: build xanh, ảnh xuất xong, Dokploy báo "done", mà service 0/1 vì
# MODULE_NOT_FOUND — tức mọi tín hiệu xanh đều ở sai chỗ cần đo.
#
# Chép `.next/static` vào trước khi chạy: đây đúng là bước Dockerfile hay quên, nên để
# lần chạy thử đi qua cùng một cấu trúc thư mục với lúc chạy thật.
RUN cp -r .next/static .next/standalone/.next/static \
 && cp -r public .next/standalone/public \
 && cd .next/standalone \
 && (PORT=3000 HOSTNAME=127.0.0.1 node server.js & echo $! > /tmp/pid) \
 && for i in $(seq 1 30); do \
      code=$(node -e "fetch('http://127.0.0.1:3000/sign-in').then(r=>console.log(r.status)).catch(()=>console.log(0))" 2>/dev/null); \
      [ "$code" = "200" ] && break; sleep 1; \
    done; \
    kill "$(cat /tmp/pid)" 2>/dev/null; \
    if [ "$code" != "200" ]; then \
      echo "LỖI: bản standalone không phục vụ được /sign-in (nhận '$code')."; \
      echo "     Hay gặp nhất: node_modules thiếu file vì pnpm dựng bằng symlink."; \
      echo "     Kiểm: node-linker=hoisted còn trong .npmrc không."; exit 1; \
    fi; \
    echo "chạy thử standalone: /sign-in trả 200 ✓"

# ─────────────────────────── 3. chạy ───────────────────────────
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
# Commit của bản build, đọc qua /api/version. Workflow deploy chờ tới khi đường đó báo
# đúng commit vừa push — "Dokploy báo done" không chứng minh container đang chạy bản mới.
ARG GIT_SHA=unknown
ENV GIT_SHA=$GIT_SHA
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# `output: "standalone"` gom sẵn node_modules cần thiết, nhưng KHÔNG gom `public/`
# và `.next/static` — hai thứ đó phải chép tay, thiếu là trang mất CSS/ảnh.
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

# Trang /sign-in là trang công khai duy nhất chắc chắn trả 200 khi app khoẻ.
# Đừng dò "/" — nó chuyển hướng về /sign-in, healthcheck đọc 307 là coi như chết.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/sign-in').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
