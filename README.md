# 🎨 GALERÍA - Sistema de Venta de Imágenes Premium

Una aplicación web moderna para gestionar y vender paquetes de imágenes con integración Stripe, carga de archivos ZIP y galería interactiva.

## 🎯 Características

✨ **Portada Atractiva** - Hero section con animaciones
📸 **Galería Interactiva** - Visualizador de imágenes con navegación
💳 **Pagos con Stripe** - Sistema de cobro integrado
📦 **Carga de ZIP** - Sube paquetes de imágenes comprimidas
🎨 **Diseño Responsive** - Funciona en móvil, tablet y escritorio
⚡ **Rendimiento Optimizado** - Carga rápida de imágenes
🔐 **Seguridad** - Validación de archivos y rutas

## 🚀 Instalación Rápida

### 1. Clona el repositorio
```bash
git clone https://github.com/ORION1612/GALERIA.git
cd GALERIA
```

### 2. Instala dependencias
```bash
npm install
```

### 3. Configura Stripe
- Ve a https://dashboard.stripe.com/apikeys
- Copia tus claves API
- Edita `.env`:

```env
PORT=3000
STRIPE_PUBLIC_KEY=pk_test_TU_CLAVE_PUBLICA
STRIPE_SECRET_KEY=sk_test_TU_CLAVE_SECRETA
DOMAIN=http://localhost:3000
```

### 4. Inicia el servidor
```bash
npm start
```

Abre http://localhost:3000 en tu navegador 🎉

## 📁 Estructura del Proyecto

```
GALERIA/
├── server.js                 # Backend Express + API
├── package.json             # Dependencias
├── .env                     # Variables de configuración (NO compartir)
├── public/
│   ├── index.html          # Página principal
│   ├── js/
│   │   └── app.js          # Lógica del frontend
│   └── css/
│       └── styles.css      # Estilos
├── uploads/                # Archivos ZIP subidos
├── extracted/              # Imágenes extraídas
└── README.md              # Este archivo
```

## 🔧 Endpoints de la API

### Galerías
```
GET  /api/galleries           # Obtener todas las galerías
GET  /api/gallery/:id         # Obtener imágenes de una galería
```

### Pagos
```
POST /api/create-checkout-session  # Crear sesión Stripe
GET  /api/stripe-config            # Configuración Stripe
```

### Subidas
```
POST /api/upload-zip          # Subir archivo ZIP
GET  /api/image               # Obtener imagen
```

## 📝 Cómo Usar

### Para Visitantes (Comprar)
1. 👀 Ver galerías disponibles
2. ❤️ Hacer clic en una galería para ver preview
3. ◀️▶️ Navegar con botones o flechas del teclado
4. 💳 Hacer clic en "Comprar" para pagar con Stripe

### Para Administradores (Subir Imágenes)
1. 📋 Crear carpeta con imágenes
2. 📦 Comprimirla en ZIP
3. ⬆️ Ir a "Subir Paquete"
4. 📤 Arrastrar ZIP o hacer clic para seleccionar
5. ✅ Las imágenes se mostrarán automáticamente

## 🎨 Personalización

### Cambiar colores
Edita `public/css/styles.css`:
```css
:root {
    --primary-color: #6366f1;      /* Color principal */
    --secondary-color: #ec4899;    /* Color secundario */
    --dark-bg: #0f172a;
    --light-bg: #f8fafc;
}
```

### Cambiar precio de galerías
En `public/js/app.js`, función `payForGallery()`:
```javascript
const amount = 9.99;  // Cambiar este valor
```

### Cambiar tiempo de bienvenida
En `public/js/app.js`, después de subir:
```javascript
setTimeout(() => {
    resetUploadForm();
    loadGalleries();
}, 2000);  // Milisegundos
```

## 🔒 Seguridad

⚠️ **IMPORTANTE para Producción:**
- Nunca commits el `.env` con claves reales
- Usa HTTPS en producción
- Valida todos los uploads del lado del servidor ✓
- Implementa autenticación para subidasen producción
- Usa variables de entorno seguras

## 📦 Desarrollo

### Agregar más formatos de imagen
Edita `server.js`, función `findImages()`:
```javascript
const extensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
```

### Cambiar límite de tamaño de ZIP
```javascript
const upload = multer({
    storage: storage,
    limits: { fileSize: 100 * 1024 * 1024 },  // 100MB
    ...
});
```

## 🚀 Deploy

### Heroku
```bash
heroku create tu-app-name
git push heroku main
heroku config:set STRIPE_PUBLIC_KEY=...
heroku config:set STRIPE_SECRET_KEY=...
```

### Vercel (Frontend) + Firebase Functions (Backend)
```bash
npm install -g vercel
vercel
```

### AWS, DigitalOcean, etc.
1. Sube el código
2. Instala Node.js
3. Configura `.env`
4. Ejecuta `npm start`

## 🐛 Troubleshooting

**Puerto 3000 en uso:**
```bash
npx kill-port 3000
npm start
```

**No se extraen imágenes del ZIP:**
- Verifica que el ZIP no está corrupto
- Asegúrate que las imágenes están en la raíz o en carpetas
- Revisa la consola del servidor

**Stripe no funciona:**
- Verifica claves en `.env`
- Usa mode `test` (pk_test_..., sk_test_...)
- Revisa cosola del navegador (F12)

**Permiso denegado al crear carpetas:**
- En Windows: Ejecuta como administrador
- En Linux/Mac: `sudo npm start`

## 🤝 Contribuir

¿Encontraste un bug o tienes ideas? 
1. Fork el repositorio
2. Crea una rama (`git checkout -b feature/mejora`)
3. Commit (`git commit -am 'Agregar mejora'`)
4. Push (`git push origin feature/mejora`)
5. Abre un Pull Request

## 📄 Licencia

MIT © 2024 GALERÍA

## ✉️ Contacto

- 🐦 Twitter: [@ORION1612](https://twitter.com)
- 📧 Email: tu@email.com
- 💬 Discord: [Servidor](https://discord.gg)

---

⭐ Si te gusta el proyecto, ¡dale una estrella! 

Hecho con ❤️ por ORION1612
