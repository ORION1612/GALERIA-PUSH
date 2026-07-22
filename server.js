const express = require('express');
require('dotenv').config();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const unzipper = require('unzipper');
const cors = require('cors');

const app = express();

// Configuración multer para archivos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.zip'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos ZIP'));
    }
  }
});

// Middleware
app.use(express.json());
app.use(express.static('public'));
app.use(cors());

// Ruta para obtener el resumen de la sesión de Stripe (para el frontend)
app.get('/api/stripe-config', (req, res) => {
  res.json({ publicKey: process.env.STRIPE_PUBLIC_KEY || 'pk_test_placeholder' });
});

// Ruta para crear sesión de pago
app.post('/api/create-checkout-session', async (req, res) => {
  try {
    const { amount, packageName } = req.body;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: packageName || 'Paquete de Imágenes',
              description: 'Descarga paquete de imágenes'
            },
            unit_amount: Math.round(amount * 100)
          },
          quantity: 1
        }
      ],
      mode: 'payment',
      success_url: `${process.env.DOMAIN || 'http://localhost:3000'}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.DOMAIN || 'http://localhost:3000'}/cancel`
    });

    res.json({ sessionId: session.id });
  } catch (error) {
    console.error('Error al crear sesión:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta para subir archivos ZIP
app.post('/api/upload-zip', upload.single('zipFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se seleccionó archivo' });
    }

    const filePath = req.file.path;
    const extractPath = path.join(__dirname, 'extracted', `${Date.now()}-extracted`);

    // Crear directorio para extraer
    if (!fs.existsSync(extractPath)) {
      fs.mkdirSync(extractPath, { recursive: true });
    }

    // Extraer ZIP
    fs.createReadStream(filePath)
      .pipe(unzipper.Extract({ path: extractPath }))
      .on('close', () => {
        // Buscar imágenes extraídas
        const images = findImages(extractPath);
        
        res.json({
          success: true,
          packageId: path.basename(extractPath),
          extractPath: extractPath.replace(/\\/g, '/'),
          images: images,
          count: images.length
        });
      })
      .on('error', (err) => {
        console.error('Error al extraer ZIP:', err);
        res.status(500).json({ error: 'Error al extraer ZIP' });
      });
  } catch (error) {
    console.error('Error en upload:', error);
    res.status(500).json({ error: error.message });
  }
});

// Función para encontrar imágenes
function findImages(dir) {
  const images = [];
  const extensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];

  function traverse(currentPath) {
    const files = fs.readdirSync(currentPath);
    files.forEach(file => {
      const filePath = path.join(currentPath, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        traverse(filePath);
      } else {
        const ext = path.extname(file).toLowerCase();
        if (extensions.includes(ext)) {
          images.push({
            name: file,
            path: filePath.replace(/\\/g, '/'),
            url: `/api/image?path=${encodeURIComponent(filePath)}`
          });
        }
      }
    });
  }

  traverse(dir);
  return images;
}

// Ruta para servir imágenes
app.get('/api/image', (req, res) => {
  try {
    const imagePath = req.query.path;
    if (!imagePath) {
      return res.status(400).json({ error: 'Path no especificado' });
    }

    // Validar que el path esté dentro del directorio permitido
    const fullPath = path.resolve(imagePath);
    if (!fullPath.includes('extracted')) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    if (fs.existsSync(fullPath)) {
      res.sendFile(fullPath);
    } else {
      res.status(404).json({ error: 'Imagen no encontrada' });
    }
  } catch (error) {
    console.error('Error al obtener imagen:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta para obtener galerías
app.get('/api/galleries', (req, res) => {
  try {
    const extractedDir = path.join(__dirname, 'extracted');
    if (!fs.existsSync(extractedDir)) {
      return res.json([]);
    }

    const galleries = [];
    const folders = fs.readdirSync(extractedDir);

    folders.forEach(folder => {
      const folderPath = path.join(extractedDir, folder);
      const stat = fs.statSync(folderPath);

      if (stat.isDirectory()) {
        const images = findImages(folderPath);
        if (images.length > 0) {
          galleries.push({
            id: folder,
            name: folder.replace(/-extracted$/, ''),
            count: images.length,
            cover: images[0].url
          });
        }
      }
    });

    res.json(galleries);
  } catch (error) {
    console.error('Error al obtener galerías:', error);
    res.status(500).json({ error: error.message });
  }
});

// Ruta para obtener imágenes de una galería específica
app.get('/api/gallery/:id', (req, res) => {
  try {
    const galleryId = req.params.id;
    const galleryPath = path.join(__dirname, 'extracted', galleryId);

    if (!fs.existsSync(galleryPath)) {
      return res.status(404).json({ error: 'Galería no encontrada' });
    }

    const images = findImages(galleryPath);
    res.json({
      id: galleryId,
      images: images
    });
  } catch (error) {
    console.error('Error al obtener galería:', error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🎨 Servidor corriendo en http://localhost:${PORT}`);
});
