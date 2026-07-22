const express = require('express');
require('dotenv').config();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const unzipper = require('unzipper');
const cors = require('cors');
const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();

// Inicializar base de datos
const db = new Database('galeria.db');
db.pragma('journal_mode = WAL');

// Crear tablas si no existen
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS galleries (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT,
    description TEXT,
    price REAL DEFAULT 0,
    rating REAL DEFAULT 0,
    reviews_count INTEGER DEFAULT 0,
    extract_path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gallery_id TEXT,
    user_id INTEGER,
    rating INTEGER,
    comment TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (gallery_id) REFERENCES galleries(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    gallery_id TEXT,
    amount REAL,
    coupon_code TEXT,
    stripe_session_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (gallery_id) REFERENCES galleries(id)
  );

  CREATE TABLE IF NOT EXISTS coupons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    discount_percent REAL,
    discount_amount REAL,
    min_purchase REAL,
    max_uses INTEGER,
    current_uses INTEGER DEFAULT 0,
    expires_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS cart (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    gallery_id TEXT,
    quantity INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (gallery_id) REFERENCES galleries(id)
  );
`);

// Configuración multer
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
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.zip') {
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

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'tu-secreto-super-seguro-cambiar-en-produccion';

// Middleware de autenticación
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return next();

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return next();
    req.user = user;
    next();
  });
};

app.use(authenticateToken);

// ============ AUTENTICACIÓN ============

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Faltan campos' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const insert = db.prepare(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)'
    );
    insert.run(username, email, hashedPassword);

    res.json({ success: true, message: 'Usuario creado' });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Contraseña incorrecta' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, {
      expiresIn: '30d'
    });

    res.json({ 
      success: true, 
      token, 
      user: { id: user.id, username: user.username, email: user.email }
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ GALERÍAS ============

app.get('/api/galleries', (req, res) => {
  try {
    const { category, search, sort } = req.query;

    let query = 'SELECT * FROM galleries WHERE 1=1';
    const params = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (name LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (sort === 'price_low') query += ' ORDER BY price ASC';
    else if (sort === 'price_high') query += ' ORDER BY price DESC';
    else if (sort === 'rating') query += ' ORDER BY rating DESC';
    else query += ' ORDER BY created_at DESC';

    const galleries = db.prepare(query).all(...params);

    res.json(galleries);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/gallery/:id', (req, res) => {
  try {
    const gallery = db.prepare('SELECT * FROM galleries WHERE id = ?').get(req.params.id);
    if (!gallery) {
      return res.status(404).json({ error: 'Galería no encontrada' });
    }

    const images = findImages(gallery.extract_path);
    const reviews = db.prepare('SELECT * FROM reviews WHERE gallery_id = ? ORDER BY created_at DESC').all(req.params.id);

    res.json({
      ...gallery,
      images: images,
      reviews: reviews
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CUPONES ============

app.post('/api/coupons/validate', (req, res) => {
  try {
    const { code, total } = req.body;

    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ?').get(code);

    if (!coupon) {
      return res.status(404).json({ error: 'Cupón no válido' });
    }

    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      return res.status(400).json({ error: 'Cupón expirado' });
    }

    if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) {
      return res.status(400).json({ error: 'Cupón ya no disponible' });
    }

    if (coupon.min_purchase && total < coupon.min_purchase) {
      return res.status(400).json({ 
        error: `Mínimo de compra: $${coupon.min_purchase}` 
      });
    }

    let discount = 0;
    if (coupon.discount_percent) {
      discount = (total * coupon.discount_percent) / 100;
    } else if (coupon.discount_amount) {
      discount = coupon.discount_amount;
    }

    const finalTotal = Math.max(0, total - discount);

    res.json({
      valid: true,
      discount: discount,
      finalTotal: finalTotal,
      coupon: coupon
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CARRITO ============

app.get('/api/cart', (req, res) => {
  try {
    if (!req.user) {
      return res.json([]);
    }

    const items = db.prepare(`
      SELECT c.*, g.name, g.price 
      FROM cart c 
      JOIN galleries g ON c.gallery_id = g.id 
      WHERE c.user_id = ?
    `).all(req.user.id);

    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/cart/add', (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Debe iniciar sesión' });
    }

    const { gallery_id } = req.body;

    const existing = db.prepare(
      'SELECT * FROM cart WHERE user_id = ? AND gallery_id = ?'
    ).get(req.user.id, gallery_id);

    if (existing) {
      db.prepare('UPDATE cart SET quantity = quantity + 1 WHERE id = ?').run(existing.id);
    } else {
      db.prepare('INSERT INTO cart (user_id, gallery_id, quantity) VALUES (?, ?, 1)').run(req.user.id, gallery_id);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/cart/:id', (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'No autenticado' });
    }

    db.prepare('DELETE FROM cart WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ COMPRAS ============

app.post('/api/create-checkout-session', async (req, res) => {
  try {
    const { items, couponCode } = req.body;
    
    let total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    if (couponCode) {
      const couponRes = await new Promise((resolve) => {
        const coupon = db.prepare('SELECT * FROM coupons WHERE code = ?').get(couponCode);
        resolve(coupon);
      });

      if (couponRes) {
        if (couponRes.discount_percent) {
          total = total * (1 - couponRes.discount_percent / 100);
        } else if (couponRes.discount_amount) {
          total = Math.max(0, total - couponRes.discount_amount);
        }
      }
    }

    const lineItems = items.map(item => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.name
        },
        unit_amount: Math.round(item.price * 100)
      },
      quantity: item.quantity
    }));

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${process.env.DOMAIN || 'http://localhost:3000'}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.DOMAIN || 'http://localhost:3000'}/cancel`,
      metadata: {
        userId: req.user ? req.user.id : 'anonymous',
        couponCode: couponCode || ''
      }
    });

    res.json({ sessionId: session.id });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/purchases', (req, res) => {
  try {
    if (!req.user) {
      return res.json([]);
    }

    const purchases = db.prepare(`
      SELECT p.*, g.name, g.price 
      FROM purchases p 
      JOIN galleries g ON p.gallery_id = g.id 
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
    `).all(req.user.id);

    res.json(purchases);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ RATINGS ============

app.post('/api/gallery/:id/review', (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Debe iniciar sesión' });
    }

    const { rating, comment } = req.body;

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating debe estar entre 1 y 5' });
    }

    db.prepare(
      'INSERT INTO reviews (gallery_id, user_id, rating, comment) VALUES (?, ?, ?, ?)'
    ).run(req.params.id, req.user.id, rating, comment);

    const avg = db.prepare(
      'SELECT AVG(rating) as avg, COUNT(*) as count FROM reviews WHERE gallery_id = ?'
    ).get(req.params.id);

    db.prepare(
      'UPDATE galleries SET rating = ?, reviews_count = ? WHERE id = ?'
    ).run(avg.avg || 0, avg.count || 0, req.params.id);

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ ARCHIVOS ============

app.post('/api/upload-zip', upload.single('zipFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No se seleccionó archivo' });
    }

    const { name, category, price, description } = req.body;
    const filePath = req.file.path;
    const extractPath = path.join(__dirname, 'extracted', `${Date.now()}-extracted`);

    if (!fs.existsSync(extractPath)) {
      fs.mkdirSync(extractPath, { recursive: true });
    }

    fs.createReadStream(filePath)
      .pipe(unzipper.Extract({ path: extractPath }))
      .on('close', () => {
        const images = findImages(extractPath);
        const galleryId = path.basename(extractPath);

        db.prepare(
          'INSERT INTO galleries (id, name, category, description, price, extract_path) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(galleryId, name || 'Sin nombre', category || 'General', description || '', parseFloat(price) || 0, extractPath);

        res.json({
          success: true,
          packageId: galleryId,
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

app.get('/api/image', (req, res) => {
  try {
    const imagePath = req.query.path;
    if (!imagePath) {
      return res.status(400).json({ error: 'Path no especificado' });
    }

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
    res.status(500).json({ error: error.message });
  }
});

// Stripe config
app.get('/api/stripe-config', (req, res) => {
  res.json({ publicKey: process.env.STRIPE_PUBLIC_KEY || 'pk_test_placeholder' });
});

// Función auxiliar
function findImages(dir) {
  const images = [];
  const extensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];

  function traverse(currentPath) {
    if (!fs.existsSync(currentPath)) return;
    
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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🎨 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📊 Base de datos: galeria.db`);
});
