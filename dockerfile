# Usar una imagen base de Nginx
FROM nginx:alpine

# Instalar curl para health checks
RUN apk add --no-cache curl

# Crear directorio de la aplicación
WORKDIR /app

# Copiar archivos estáticos de la aplicación
COPY index.html .
COPY style.css .
COPY app.js .

# Copiar configuración de Nginx
COPY nginx.conf /etc/nginx/nginx.conf

# Crear directorio para logs de Nginx
RUN mkdir -p /var/log/nginx

# Establecer permisos correctos
RUN chown -R nginx:nginx /app && \
    chmod -R 755 /app

# Exponer puerto 80
EXPOSE 80

# Salud de contenedor (health check)
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost/ || exit 1

# Iniciar Nginx
CMD ["nginx", "-g", "daemon off;"]