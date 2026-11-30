# Node 24 запускає .ts напряму, тож збирати TypeScript не треба.
FROM node:24-alpine

# su-exec — крихітна утиліта, щоб після підготовки запустити бота від користувача node.
RUN apk add --no-cache su-exec

WORKDIR /app
ENV NODE_ENV=production

# Спершу лише package*.json: поки залежності не змінюються, Docker бере цей шар із кешу.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src
# Стартовий прайс. Робочий лежить у data/ (volume з хоста), а якщо його там немає —
# docker-entrypoint.sh скопіює цей.
COPY defaults ./defaults
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

# Контейнер стартує від root лише для того, щоб виправити права на data/,
# а сам бот працює від node (див. docker-entrypoint.sh).
# Через "sh скрипт" — щоб не залежати від прав на виконання файлу (з Windows вони губляться).
ENTRYPOINT ["/bin/sh", "/usr/local/bin/docker-entrypoint.sh"]
CMD ["node", "src/bot.ts"]
