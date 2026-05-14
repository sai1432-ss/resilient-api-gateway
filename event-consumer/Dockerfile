# Use a lightweight Node.js 20 image
FROM node:20-alpine

# Set the working directory
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install --production

# Copy the source code
COPY . .

# Start the application
CMD ["node", "src/consumer.js"]