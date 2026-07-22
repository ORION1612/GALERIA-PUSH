# 🚀 GUÍA DE SETUP - GALERÍA PREMIUM

## 1️⃣ Configurar GitHub

Si te pide autenticación en GitHub:

### Opción A: Con Personal Access Token (Recomendado)
```bash
# 1. Ve a https://github.com/settings/tokens
# 2. Click en "Generate new token" → "Generate new token (classic)"
# 3. Dale nombre: "GALERIA-PUSH"
# 4. Marca: repo, write:packages
# 5. Copia el token

# 6. En terminal, copia el token cuando pida contraseña:
git push -u origin main

# Cuando pida contraseña, pega el token
```

### Opción B: Con SSH (Avanzado)
```bash
# Generar clave SSH
ssh-keygen -t ed25519 -C "tu@email.com"

# Agregar a GitHub: https://github.com/settings/keys
# Luego cambiar URL:
git remote set-url origin git@github.com:ORION1612/GALERIA.git
git push -u origin main
```

## 2️⃣ Configurar Stripe

### Paso 1: Crear cuenta Stripe
- Ve a https://dashboard.stripe.com/register
- Crea cuenta (gratis para testing)

### Paso 2: Obtener claves API
- Dashboard → Developers → API Keys
- Tienes 2 conjuntos de claves (Test/Live)
- Para desarrollo, usa **TEST** (pk_test_..., sk_test_...)

### Paso 3: Actualizar .env
```bash
# Edita el archivo .env:
STRIPE_PUBLIC_KEY=pk_test_ABC123...
STRIPE_SECRET_KEY=sk_test_ABC123...
```

⚠️ NUNCA comitees el .env con claves reales

## 3️⃣ Ejecutar Localmente

```bash
# Instalar dependencias (ya hecho)
npm install

# Iniciar servidor
npm start

# Abre en navegador:
# http://localhost:3000
```

## 4️⃣ Probar Funcionalidades

### Probar Carga de ZIP
1. Crea una carpeta con algunas imágenes
2. Comprime en ZIP (Click derecho → Comprimir)
3. Ve a http://localhost:3000
4. Scroll a "Subir Paquete"
5. Arrastra el ZIP

### Probar Galería
- Las imágenes subidas aparecen automáticamente
- Click en una galería para verla
- Usa ◀️ ▶️ para navegar
- Usa flechas del teclado también

### Probar Stripe (Testing)
- Click en "Comprar"
- Te lleva a página de Stripe
- Usa tarjeta de prueba: **4242 4242 4242 4242**
- Fecha: 12/34
- CVV: 567
- Click "Pagar"

## 5️⃣ Deploying en Producción

### Opción 1: Heroku (Más fácil)
```bash
# Instalar Heroku CLI
npm install -g heroku

# Loguear
heroku login

# Crear app
heroku create tu-app-galeria

# Configurar variables
heroku config:set STRIPE_PUBLIC_KEY=pk_live_...
heroku config:set STRIPE_SECRET_KEY=sk_live_...
heroku config:set DOMAIN=https://tu-app-galeria.herokuapp.com

# Deploy
git push heroku main
```

### Opción 2: Railway (Gratis)
- Ve a https://railway.app
- Click "Deploy from GitHub"
- Conecta tu repo
- Agrega variables en Environment

### Opción 3: Render
- https://render.com
- Nuevo Web Service
- Conecta GitHub
- Build: npm install
- Start: npm start

## 6️⃣ Personalización Avanzada

### Cambiar estilo de la portada
📄 `public/css/styles.css`
```css
.hero {
    background: linear-gradient(135deg, #6366f1 0%, #ec4899 100%);
}
```

### Cambiar precio
📄 `public/js/app.js`
Función `payForGallery()`:
```javascript
const amount = 19.99;  // Cambia aquí
```

### Agregar más extensiones de imagen
📄 `server.js`
Función `findImages()`:
```javascript
const extensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
```

### Subir límite de archivo
📄 `server.js`
```javascript
const upload = multer({
    ...
    limits: { fileSize: 500 * 1024 * 1024 },  // 500MB
});
```

## 7️⃣ Troubleshooting

**Error: "port 3000 already in use"**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID XXXX /F

# macOS/Linux
lsof -i :3000
kill -9 PID
```

**Error: "STRIPE_PUBLIC_KEY is not set"**
- Crea archivo `.env`
- Copia valores de `example.env`
- Agrega tus claves Stripe

**Error: "Permission denied"**
```bash
# Linux/Mac
sudo npm start
```

**Las imágenes no se ven en la galería**
1. Verifica que el ZIP está bien comprimido
2. Asegúrate que las imágenes están en la raíz o primer nivel
3. Comprueba la consola del servidor (npm start)

## 📞 Soporte

Si algo no funciona:
1. Revisa la consola del navegador (F12 → Console)
2. Revisa la consola del servidor (terminal de npm start)
3. Lee los mensajes de error completos
4. Verifica la sección Troubleshooting arriba

---

🎉 ¡Ahora estás listo para vender imágenes!

¿Preguntas? Abre un issue en GitHub o contacta al equipo.
