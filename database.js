const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

function readJSON(file) {
  const fp = path.join(DATA_DIR, file);
  if (!fs.existsSync(fp)) return null;
  try {
    return JSON.parse(fs.readFileSync(fp, 'utf-8'));
  } catch (err) {
    console.error(`Failed to parse ${file}:`, err.message);
    return null;
  }
}

function writeJSON(file, data) {
  const fp = path.join(DATA_DIR, file);
  fs.writeFileSync(fp, JSON.stringify(data, null, 2));
}

// ---------------- Seed products ----------------
function initProducts() {
  let products = readJSON('products.json');
  
  // If no products exist OR if we still have the old dollar products, reset them
  if (!products || (products.length > 0 && products[0].price < 100)) {
    products = [
      { id: 1,  name: 'TP-Link Archer AX21 WiFi 6 Router', category: 'Router',     brand: 'TP-Link',       price: 10500,  stock: 25,  rating: 4.6, image: '📶', description: 'Dual-band WiFi 6 router with 1.8Gbps speed, 4 antennas, WPA3 security.' },
      { id: 2,  name: 'Netgear Nighthawk R7000',            category: 'Router',     brand: 'Netgear',       price: 19500,  stock: 15,  rating: 4.7, image: '📡', description: 'AC1900 dual-band gigabit router, ideal for large homes and gaming.' },
      { id: 3,  name: 'Asus RT-AX58U WiFi 6',               category: 'Router',     brand: 'Asus',          price: 17000,  stock: 18,  rating: 4.5, image: '📶', description: 'WiFi 6 router with AiProtection, 2.4/5GHz, great for streaming.' },
      { id: 4,  name: 'Linksys MR7350 Mesh Router',         category: 'Router',     brand: 'Linksys',       price: 13000,  stock: 12,  rating: 4.4, image: '📡', description: 'Mesh WiFi 6 router, covers up to 1700 sq ft, easy app setup.' },
      { id: 5,  name: 'TP-Link EAP225 Omada Access Point',  category: 'Hotspot',    brand: 'TP-Link',       price: 8000,   stock: 30,  rating: 4.6, image: '📡', description: 'Ceiling-mount wireless access point, PoE, perfect for cafes & offices.' },
      { id: 6,  name: 'Ubiquiti UniFi U6-Lite AP',          category: 'Hotspot',    brand: 'Ubiquiti',      price: 17000,  stock: 20,  rating: 4.8, image: '🛜', description: 'Enterprise-grade WiFi 6 access point with cloud management.' },
      { id: 7,  name: 'TP-Link RE550 Range Extender',       category: 'Extender',   brand: 'TP-Link',       price: 6500,   stock: 40,  rating: 4.3, image: '📶', description: 'AC1900 WiFi extender, dual-band, covers up to 2800 sq ft.' },
      { id: 8,  name: 'Netgear EX8000 Tri-band Extender',   category: 'Extender',   brand: 'Netgear',       price: 12000,  stock: 22,  rating: 4.5, image: '📡', description: 'Tri-band WiFi mesh extender, 3Gbps, one WiFi name, smart roaming.' },
      { id: 9,  name: 'TP-Link TL-SG108 8-Port Switch',     category: 'Networking', brand: 'TP-Link',       price: 4000,   stock: 50,  rating: 4.7, image: '🔌', description: 'Gigabit unmanaged switch, plug & play, metal casing.' },
      { id: 10, name: 'Cat6 Ethernet Cable 50ft',           category: 'Networking', brand: 'Generic',       price: 1500,   stock: 100, rating: 4.6, image: '🔗', description: 'High-speed Cat6 ethernet cable, RJ45, for routers & switches.' },
      { id: 11, name: 'WiFi Router Wall Mount Bracket',     category: 'Accessory',  brand: 'Generic',       price: 1000,   stock: 75,  rating: 4.2, image: '🔧', description: 'Universal router wall mount, easy install, screw kit included.' },
      { id: 12, name: 'PoE Injector Adapter 48V',           category: 'Accessory',  brand: 'TP-Link',       price: 2500,   stock: 35,  rating: 4.4, image: '⚡', description: 'PoE injector for access points and IP cameras, 48V.' }
    ];
    writeJSON('products.json', products);
  }
  return products;
}

// ---------------- Products CRUD ----------------
function getProducts() { return readJSON('products.json') || []; }

function saveProducts(list) {
  writeJSON('products.json', list);
  return list;
}

function addProduct(product) {
  const products = getProducts();
  const newId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
  const newProduct = {
    id: newId,
    name: product.name || 'Unnamed',
    category: product.category || 'Accessory',
    brand: product.brand || 'Generic',
    price: Number(product.price) || 0,
    stock: Number(product.stock) || 0,
    rating: Number(product.rating) || 4.5,
    image: product.image || '📦',           // emoji OR /uploads/filename.jpg
    description: product.description || ''
  };
  products.push(newProduct);
  saveProducts(products);
  return newProduct;
}

function updateProduct(id, updates) {
  const products = getProducts();
  const idx = products.findIndex(p => p.id === Number(id));
  if (idx === -1) return null;
  products[idx] = {
    ...products[idx],
    ...updates,
    price: updates.price != null ? Number(updates.price) : products[idx].price,
    stock: updates.stock != null ? Number(updates.stock) : products[idx].stock,
    rating: updates.rating != null ? Number(updates.rating) : products[idx].rating
  };
  saveProducts(products);
  return products[idx];
}

function deleteProduct(id) {
  const products = getProducts();
  const filtered = products.filter(p => p.id !== Number(id));
  saveProducts(filtered);
  return filtered.length !== products.length;
}

// ---------------- Services ----------------
function initServices() {
  let services = readJSON('services.json');
  if (!services || services.length !== 8) { // Force update if old format detected
    services = [
      { id: 1, name: 'WiFi Installation (Monthly - Own Router)', duration: 'Monthly', price: 1500 },
      { id: 2, name: 'Cyber Services (Browsing/Internet)', duration: 'Per session', price: 10 },
      { id: 3, name: 'Printing', duration: 'Per page', price: 10 },
      { id: 4, name: 'Photocopy', duration: 'Per page', price: 5 },
      { id: 5, name: 'Lamination', duration: 'Per document', price: 50 },
      { id: 6, name: 'Binding', duration: 'Per document', price: 70 },
      { id: 7, name: 'Hotspot Setup & Installation', duration: 'One-time setup', price: 5000 },
      { id: 8, name: 'CCTV Installation', duration: 'One-time setup', price: 4500 }
          ];
    writeJSON('services.json', services);
  }
  return services;
}

// ---------------- Orders ----------------
function getOrders() { return readJSON('orders.json') || []; }

function saveOrder(order) {
  const orders = getOrders();

  if (order.id != null) {
    const idx = orders.findIndex(o => o.id === order.id);
    if (idx !== -1) {
      orders[idx] = { ...orders[idx], ...order, updatedAt: new Date().toISOString() };
      writeJSON('orders.json', orders);
      return orders[idx];
    }
  }

  order.id = Date.now();
  order.createdAt = new Date().toISOString();
  order.status = order.status || 'pending';
  orders.push(order);
  writeJSON('orders.json', orders);
  return order;
}

// ---------------- Bookings ----------------
function getBookings() { return readJSON('bookings.json') || []; }

function saveBooking(b) {
  const bookings = getBookings();

  if (b.id != null) {
    const idx = bookings.findIndex(x => x.id === b.id);
    if (idx !== -1) {
      bookings[idx] = { ...bookings[idx], ...b, updatedAt: new Date().toISOString() };
      writeJSON('bookings.json', bookings);
      return bookings[idx];
    }
  }

  b.id = Date.now();
  b.createdAt = new Date().toISOString();
  b.status = b.status || 'pending';
  bookings.push(b);
  writeJSON('bookings.json', bookings);
  return b;
}

module.exports = {
  initProducts, initServices,
  getProducts, addProduct, updateProduct, deleteProduct,
  getServices: () => initServices(),
  getOrders, saveOrder,
  getBookings, saveBooking
};