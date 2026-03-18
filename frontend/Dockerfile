FROM node:alpine

WORKDIR /time-app

COPY package*.json .

RUN npm install

COPY . . 

EXPOSE 8900

CMD ["npm", "run", "dev"]
