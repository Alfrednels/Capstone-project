# Multi-stage build for Angular frontend
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY ecommerce-app/package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY ecommerce-app/  .

# Build the application
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built application from builder stage
COPY --from=builder /app/dist/ecommerce-app/browser /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

# Expose port 80
EXPOSE 4200

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
