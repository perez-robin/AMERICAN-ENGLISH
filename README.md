# American English Daily

Aplicación web educativa progresiva (PWA) para organizar el estudio diario de inglés estadounidense desde cualquier navegador, con almacenamiento 100 % local (`localStorage`), sin servidores ni cuentas.

## Ejecutar el proyecto localmente

Requisitos: Node.js 18 o superior y `npm`.

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo
npm run dev
```

Abre en tu navegador la dirección indicada en consola (por defecto `http://localhost:3000`).

Para comprobar la compilación de producción y previsualizarla localmente (incluyendo el Service Worker):

```bash
npm run build
npm run preview
```

## Publicar en un servicio de alojamiento estático

El comando `npm run build` genera los archivos estáticos listos para publicar dentro de la carpeta `dist/`.

- **Netlify**: Conecta el repositorio o sube la carpeta `dist/`. Comando de compilación: `npm run build`. Directorio de publicación: `dist`.
- **Vercel**: Importa el proyecto con preset **Vite**. Build Command: `npm run build`. Output Directory: `dist`.
- **Cloudflare Pages**: Build command: `npm run build`. Build output directory: `dist`.
- **GitHub Pages**: Genera `dist/` con `npm run build` y publica el contenido de `dist/` mediante GitHub Actions (si usas un subdirectorio como `/mi-repo/`, configura `base: '/mi-repo/'` en `vite.config.ts`).
