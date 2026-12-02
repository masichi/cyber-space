const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- Admin config ----------
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Lamech@123';
const ADMIN_TOKEN = 'cyber-admin-secret-' + Date.now(); 

// ---------- Uploads folder ----------
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safe = 'product-' + Date.now() + '-' + Math.round(Math.random() * 1e6) + ext;
    cb(null, safe);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /image\/(jpeg|png|webp|gif)/.test(file.mimetype);
    cb(ok ? null : new Error('Only JPG, PNG, WEBP or GIF images allowed'), ok);
  }
});

// ---------- Middleware ----------
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Logger
app.use((req, res, next) => {
  if (req.path.startsWith('/api')) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  }
  next();
});

// ---------- Admin auth middleware ----------
function requireAdmin(req, res, next) {
  const token = req.headers['x-admin-token'] || req.query.adminToken;
  if (token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized — admin login required' });
  }
  next();
}

// ---------- Init ----------
db.initProducts();
db.initServices();

// ==================================================
// ADMIN LOGIN
// ==================================================
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ error: 'Password required' });
  if (password !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Wrong password' });
  res.json({ success: true, token: ADMIN_TOKEN });
});

// ==================================================
// PRODUCTS (public read)
// ==================================================
app.get('/api/products', (req, res) => {
  try {
    let products = db.getProducts();
    const { category, search, sort } = req.query;

    if (category && category !== 'All') {
      products = products.filter(p => p.category === category);
    }
    if (search) {
      const q = search.toLowerCase();
      products = products.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }
    if (sort === 'price-asc') products.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') products.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') products.sort((a, b) => b.rating - a.rating);
    else if (sort === 'name') products.sort((a, b) => a.name.localeCompare(b.name));

    res.json(products);
  } catch (err) {
    console.error('GET /api/products error:', err);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

app.get('/api/products/:id', (req, res) => {
  const p = db.getProducts().find(p => p.id === Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Product not found' });
  res.json(p);
});

// ==================================================
// PRODUCTS (admin write)
// ==================================================
app.post('/api/admin/products', requireAdmin, upload.single('imageFile'), (req, res) => {
  try {
    const body = req.body || {};
    let imageValue = body.image || '📦';
    if (req.file) imageValue = '/uploads/' + req.file.filename;
    const product = db.addProduct({ ...body, image: imageValue });
    res.status(201).json({ success: true, product });
  } catch (err) {
    console.error('POST /api/admin/products error:', err);
    res.status(500).json({ error: err.message || 'Failed to add product' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, upload.single('imageFile'), (req, res) => {
  try {
    const body = req.body || {};
    const updates = { ...body };
    if (req.file) updates.image = '/uploads/' + req.file.filename;
    const updated = db.updateProduct(req.params.id, updates);
    if (!updated) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, product: updated });
  } catch (err) {
    console.error('PUT /api/admin/products/:id error:', err);
    res.status(500).json({ error: err.message || 'Failed to update product' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const ok = db.deleteProduct(req.params.id);
  if (!ok) return res.status(404).json({ error: 'Product not found' });
  res.json({ success: true });
});

// ==================================================
// SERVICES
// ==================================================
app.get('/api/services', (req, res) => res.json(db.getServices()));

// ==================================================
// ORDERS
// ==================================================
app.post('/api/orders', (req, res) => {
  try {
    const { customer, items, subtotal, delivery, tax, total } = req.body;

    if (!customer || typeof customer !== 'object') {
      return res.status(400).json({ error: 'Missing customer info' });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }
    if (typeof total !== 'number' || total <= 0) {
      return res.status(400).json({ error: 'Invalid total' });
    }

    const required = ['name', 'email', 'phone', 'address', 'city', 'zip', 'country'];
    const missing = required.filter(k => !customer[k]);
    if (missing.length) {
      return res.status(400).json({ error: `Missing customer fields: ${missing.join(', ')}` });
    }

    const order = db.saveOrder({
      customer, items,
      subtotal: Number(subtotal) || 0,
      delivery: Number(delivery) || 0,
      tax: Number(tax) || 0,
      total: Number(total),
      status: 'pending'
    });

    res.status(201).json({ success: true, order });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    res.status(500).json({ error: 'Failed to place order' });
  }
});

// Admin: list all orders
app.get('/api/admin/orders', requireAdmin, (req, res) => {
  res.json(db.getOrders());
});

// Public: single order (for confirmation page)
app.get('/api/orders/:id', (req, res) => {
  const order = db.getOrders().find(o => o.id === Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// Admin: update order status
app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const orders = db.getOrders();
  const order = orders.find(o => o.id === id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const { status } = req.body;
  const allowed = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
  if (!status || !allowed.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${allowed.join(', ')}` });
  }

  order.status = status;
  order.updatedAt = new Date().toISOString();
  db.saveOrder(order);
  res.json({ success: true, order });
});

// ==================================================
// BOOKINGS
// ==================================================
app.post('/api/bookings', (req, res) => {
  const { name, phone, service, date, notes } = req.body;
  if (!name || !phone || !service || !date) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const booking = db.saveBooking({
    name: String(name).trim(),
    phone: String(phone).trim(),
    service: String(service).trim(),
    date: String(date).trim(),
    notes: notes ? String(notes).trim() : '',
    status: 'pending'
  });
  res.status(201).json({ success: true, booking });
});

app.get('/api/admin/bookings', requireAdmin, (req, res) => {
  res.json(db.getBookings());
});

app.patch('/api/admin/bookings/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const bookings = db.getBookings();
  const b = bookings.find(x => x.id === id);
  if (!b) return res.status(404).json({ error: 'Booking not found' });

  const { status } = req.body;
  const allowed = ['pending', 'confirmed', 'completed', 'cancelled'];
  if (!status || !allowed.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${allowed.join(', ')}` });
  }

  b.status = status;
  b.updatedAt = new Date().toISOString();
  db.saveBooking(b);
  res.json({ success: true, booking: b });
});

// ==================================================
// DASHBOARD STATS (admin)
// ==================================================
app.get('/api/admin/stats', requireAdmin, (req, res) => {
  const orders = db.getOrders();
  const bookings = db.getBookings();
  const products = db.getProducts();

  const revenue = orders
    .filter(o => o.status !== 'cancelled')
    .reduce((s, o) => s + (o.total || 0), 0);

  res.json({
    totalProducts: products.length,
    lowStock: products.filter(p => p.stock <= 5).length,
    totalOrders: orders.length,
    pendingOrders: orders.filter(o => o.status === 'pending').length,
    totalBookings: bookings.length,
    pendingBookings: bookings.filter(b => b.status === 'pending').length,
    revenue: +revenue.toFixed(2)
  });
});

// ==================================================
// PUBLIC ORDER TRACKING (NEW ROUTE)
// ==================================================
app.get('/api/track', (req, res) => {
  const { phone } = req.query;
  if (!phone) return res.status(400).json({ error: 'Phone number required' });

  // Clean the phone number (remove spaces, +, etc) to match reliably
  const cleanPhone = String(phone).replace(/\D/g, '');
  const orders = db.getOrders();

  // Find orders where the phone number matches (ignores formatting differences)
  const matchedOrders = orders.filter(o => {
    const orderPhone = String(o.customer?.phone || '').replace(/\D/g, '');
    return orderPhone.includes(cleanPhone) || cleanPhone.includes(orderPhone);
  });

  res.json(matchedOrders);
});

// ==================================================
// API 404
// ==================================================
app.use('/api', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

// ==================================================
// SPA fallback
// ==================================================
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ==================================================
// Global error handler
// ==================================================
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

// ==================================================
// Start
// ==================================================
app.listen(PORT, () => {
  console.log('');
  console.log('  ╔══════════════════════════════════════════════╗');
  console.log('  ║   ✅  Cyberspace Cafe server is running      ║');
  console.log(`  ║   🌐  http://localhost:${PORT}                  ║`);
  console.log(`  ║   🛡️   Admin: http://localhost:${PORT}/admin-login.html`);
  console.log(`  ║   🔑  Admin password: ${ADMIN_PASSWORD.padEnd(20)}║`);
  console.log('  ╚══════════════════════════════════════════════╝');
  console.log('');
});