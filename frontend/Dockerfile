FROM node:20-alpine AS build

WORKDIR /app

# copy dependency files
COPY package.json package-lock.json* ./

# install dependencies
RUN npm install

# copy source code
COPY . .

# build React app
RUN npm run build


# production server
FROM nginx:alpine

# copy build output
COPY --from=build /app/build /usr/share/nginx/html

# nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]