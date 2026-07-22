# 🚀 NUEVAS FEATURES - GALERÍA PRO

## ✨ Funcionalidades Agregadas

### 1. 💳 AUTENTICACIÓN CON JWT
```bash
POST /api/auth/register
Body: { username, email, password }

POST /api/auth/login
Body: { email, password }
Response: { token, user }
```

Usar token en futuras requests:
```
Headers: Authorization: Bearer {token}
```

### 2. 🛒 CARRITO DE COMPRAS
```bash
GET /api/cart              # Ver carrito del usuario
POST /api/cart/add         # Agregar al carrito
DELETE /api/cart/:id       # Quitar del carrito
```

### 3. 🎁 SISTEMA DE CUPONES
```bash
POST /api/coupons/validate
Body: { code, total }
Response: { valid, discount, finalTotal }
```

**Crear cupones en BD:**
```sql
INSERT INTO coupons (code, discount_percent, min_purchase, expires_at)
VALUES ('DESCUENTO20', 20, 10.00, '2026-12-31 23:59:59');
```

### 4. ⭐ RATINGS Y REVIEWS
```bash
POST /api/gallery/:id/review
Body: { rating (1-5), comment }
```

Las reviews se agregan automáticamente y el rating se promedia.

### 5. 🔍 BÚSQUEDA Y FILTROS AVANZADOS
```bash
GET /api/galleries?search=naturaleza          # Buscar por nombre
GET /api/galleries?category=Viajes            # Filtrar por categoría
GET /api/galleries?sort=price_low             # Ordenar por precio (bajo)
GET /api/galleries?sort=price_high            # Ordenar por precio (alto)
GET /api/galleries?sort=rating                # Ordenar por rating
```

Combinables:
```bash
GET /api/galleries?category=Naturaleza&sort=rating&search=montaña
```

### 6. 📊 BASE DE DATOS PERSISTENTE

**Tablas automaticamente creadas:**

| Tabla | Descripción |
|-------|------------|
| `users` | Usuarios registrados |
| `galleries` | Paquetes de imágenes |
| `reviews` | Calificaciones y comentarios |
| `purchases` | Historial de compras |
| `coupons` | Códigos de descuento |
| `cart` | Carrito de compras |

### 7. 📈 HISTORIAL DE COMPRAS
```bash
GET /api/purchases         # Ver todas tus compras (requiere auth)
```

### 8. 💰 DESCUENTOS AVANZADOS
- **Por cupón:** Código aplicable a cualquier compra
- **Por cantidad:** Descuentos automáticos
- **Por categoría:** Diferentes precios por tipo

---

## 📝 CÓMO USAR EN FRONTEND

### Ejemplo: Login
```javascript
const response = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    email: 'usuario@ejemplo.com',
    password: 'password123'
  })
});

const { token } = await response.json();
localStorage.setItem('token', token);
```

### Ejemplo: Agregar al carrito
```javascript
const token = localStorage.getItem('token');
await fetch('/api/cart/add', {
  method: 'POST',
  headers: { 
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ gallery_id: '123-extracted' })
});
```

### Ejemplo: Validar cupón
```javascript
const response = await fetch('/api/coupons/validate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ 
    code: 'DESCUENTO20',
    total: 50
  })
});

const { valid, discount, finalTotal } = await response.json();
```

### Ejemplo: Agregar review
```javascript
const token = localStorage.getItem('token');
await fetch('/api/gallery/123-extracted/review', {
  method: 'POST',
  headers: { 
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ 
    rating: 5,
    comment: '¡Excelente paquete de imágenes!'
  })
});
```

---

## 🔧 CREAR CUPONES DESDE TERMINAL

### Con SQLite CLI:
```bash
sqlite3 galeria.db
INSERT INTO coupons (code, discount_percent, min_purchase, max_uses, expires_at) 
VALUES ('BIENVENIDA15', 15, 0, 100, '2026-12-31 23:59:59');
```

### Tipos de descuentos:
- **Porcentaje:** `discount_percent = 20` (20% de descuento)
- **Monto fijo:** `discount_amount = 5` ($5 de descuento)
- **Compra mínima:** `min_purchase = 10` (solo si compra ≥ $10)
- **Usos limitados:** `max_uses = 50` (máximo 50 usos)
- **Expiración:** `expires_at = '2026-12-31 23:59:59'`

---

## 📦 SUBIR GALERÍAS CON DATOS

Ahora al subir puedes especificar:
```
- name: Nombre del paquete
- category: Categoría (Naturaleza, Viajes, Psicología, etc.)
- price: Precio en dólares
- description: Descripción del paquete
```

---

## 🎯 CASOS DE USO

### 1. Venta de múltiples paquetes
- ✅ Cada usuario ve su historial de compras
- ✅ Carrito para comprar varios paquetes juntos
- ✅ Cupones para promociones

### 2. Psicología y cursos
- ✅ Categorías para organizar contenido
- ✅ Búsqueda avanzada
- ✅ Reviews para validar calidad
- ✅ Precios diferentes por paquete

### 3. Marketplace
- ✅ Múltiples vendedores (futura expansión)
- ✅ Descuentos y promociones
- ✅ Historial completo de transacciones

---

## ⚡ PRÓXIMOS PASOS

1. ✅ Backend listo con todas las features
2. ⏳ Frontend mejorado para usar estas APIs
3. ⏳ Dashboard de vendedor
4. ⏳ Sistema de comisiones
5. ⏳ Analytics y estadísticas
6. ⏳ Soporte técnico vía chat

---

## 🔒 SEGURIDAD

- ✅ Contraseñas hasheadas con bcrypt
- ✅ JWT para autenticación
- ✅ Validación de rutas de archivos
- ✅ Protección contra inyección SQL

**En producción:**
- Cambiar `JWT_SECRET` a algo seguro y aleatorio
- Usar HTTPS obligatoriamente
- Validar todas las entradas del usuario
- Implementar rate limiting
- Agregar logging y monitoreo

---

## 📊 BASE DE DATOS

Ubicación: `galeria.db` (SQLite)

Para acceder:
```bash
sqlite3 galeria.db

# Ver todas las tablas
.tables

# Ver estructura de tabla
.schema users

# Hacer queries
SELECT * FROM galleries WHERE category = 'Naturaleza';
```

---

¡GALERÍA está listo para monetizar tu contenido! 🚀
