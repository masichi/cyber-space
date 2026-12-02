// ============================================================
// Cyberspace Cafe — Admin Dashboard
// Handles: Auth, Dashboard stats, Product CRUD, Order management,
//          and Booking management.
// ============================================================

const TOKEN = localStorage.getItem('adminToken');

// Redirect to login if no token is found
if (!TOKEN) {
  window.location.href = 'admin-login.html';
}

// ---------- Helpers ----------
async function adminApi(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: {
      'x-admin-token': TOKEN,
      ...(opts.body && !(opts.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(opts.headers || {})
    }
  });
  
  if (res.status === 401) {
    localStorage.removeItem('adminToken');
    window.location.href = 'admin-login.html';
    throw new Error('Unauthorized');
  }
  
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  
  return res.json();
}

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(window._t);
  window._t = setTimeout(() => t.classList.remove('show'), 3000);
}

// Formats prices as Ksh with commas (e.g., Ksh 10,500)
function money(n) { 
  return 'Ksh ' + Number(n || 0).toLocaleString(); 
}

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  } catch { 
    return iso; 
  }
}

// ---------- Render Thumbnail ----------
function renderThumb(img) {
  if (!img) return `<div class="emoji-thumb">📦</div>`;
  
  // Check if it's an uploaded image path
  if (img.startsWith('/uploads/')) {
    return `<img src="${img}" class="thumb" alt="product" style="width:44px; height:44px; border-radius:8px; object-fit:cover;">`;
  }
  
  // Otherwise, treat it as an emoji/text
  return `<div class="emoji-thumb">${img}</div>`;
}

// ============================================================
// TABS & NAVIGATION
// ============================================================
const navBtns = document.querySelectorAll('.admin-nav-btn');
const tabs = document.querySelectorAll('.admin-tab');

navBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    navBtns.forEach(b => b.classList.remove('active'));
    tabs.forEach(t => t.classList.remove('active'));
    
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');

    // Load data based on selected tab
    if (btn.dataset.tab === 'dashboard') loadDashboard();
    if (btn.dataset.tab === 'products') loadProducts();
    if (btn.dataset.tab === 'orders') loadOrders();
    if (btn.dataset.tab === 'bookings') loadBookings();
  });
});

// ---------- Logout ----------
document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('adminToken');
  window.location.href = 'admin-login.html';
});

// ============================================================
// DASHBOARD TAB
// ============================================================
async function loadDashboard() {
  try {
    const stats = await adminApi('/api/admin/stats');
    
    document.getElementById('statProducts').textContent = stats.totalProducts;
    document.getElementById('statOrders').textContent = stats.totalOrders;
    document.getElementById('statPendingOrders').textContent = stats.pendingOrders;
    document.getElementById('statBookings').textContent = stats.totalBookings;
    document.getElementById('statLowStock').textContent = stats.lowStock;
    document.getElementById('statRevenue').textContent = money(stats.revenue);

    const orders = await adminApi('/api/admin/orders');
    const recent = orders.slice().sort((a, b) => b.id - a.id).slice(0, 5);
    renderRecentOrders(recent);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderRecentOrders(orders) {
  const wrap = document.getElementById('recentOrders');
  if (!orders.length) {
    wrap.innerHTML = `<div class="admin-empty"><i class="fas fa-inbox"></i>No orders yet</div>`;
    return;
  }
  
  wrap.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr>
      </thead>
      <tbody>
        ${orders.map(o => `
          <tr>
            <td><strong>#${o.id}</strong></td>
            <td>
              ${o.customer?.name || '—'}<br>
              <small style="color:var(--gray)">${o.customer?.email || ''}</small>
            </td>
            <td><strong>${money(o.total)}</strong></td>
            <td><span class="status-badge status-${o.status}">${o.status}</span></td>
            <td style="color:var(--gray);font-size:0.82rem;">${fmtDate(o.createdAt)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

// ============================================================
// PRODUCTS TAB
// ============================================================
let allProductsCache = [];

async function loadProducts() {
  try {
    allProductsCache = await adminApi('/api/products');
    renderProductsTable(allProductsCache);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderProductsTable(products) {
  const wrap = document.getElementById('productsTable');
  if (!products.length) {
    wrap.innerHTML = `<div class="admin-empty"><i class="fas fa-box-open"></i>No products yet. Click "Add product" to create one.</div>`;
    return;
  }
  
  wrap.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Image</th><th>Product</th><th>Category</th>
          <th>Price</th><th>Stock</th><th>Rating</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${products.map(p => `
          <tr>
            <td>${renderThumb(p.image)}</td>
            <td class="product-name-cell">
              ${p.name}
              <small>${p.brand}</small>
            </td>
            <td>${p.category}</td>
            <td><strong>${money(p.price)}</strong></td>
            <td>
              <span style="color:${p.stock <= 5 ? 'var(--danger)' : 'inherit'};font-weight:${p.stock <= 5 ? '700' : '400'};">
                ${p.stock}
              </span>
            </td>
            <td>${p.rating} ⭐</td>
            <td>
              <button class="icon-btn primary" onclick="editProduct(${p.id})" title="Edit">
                <i class="fas fa-pen"></i>
              </button>
              <button class="icon-btn danger" onclick="deleteProduct(${p.id})" title="Delete">
                <i class="fas fa-trash"></i>
              </button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

// Search filter
document.getElementById('productSearch').addEventListener('input', (e) => {
  const q = e.target.value.toLowerCase();
  const filtered = allProductsCache.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.brand.toLowerCase().includes(q) ||
    p.category.toLowerCase().includes(q)
  );
  renderProductsTable(filtered);
});

// ---------- Add / Edit product modal ----------
const productModal = document.getElementById('productModal');
const productForm = document.getElementById('productForm');

document.getElementById('addProductBtn').addEventListener('click', () => {
  productForm.reset();
  document.getElementById('productId').value = '';
  document.getElementById('productModalTitle').textContent = 'Add product';
  document.getElementById('imagePreviewContent').textContent = '📦';
  productModal.classList.add('open');
});

document.getElementById('closeProductModal').addEventListener('click', () => {
  productModal.classList.remove('open');
});

productModal.addEventListener('click', (e) => {
  if (e.target === productModal) productModal.classList.remove('open');
});

// File chooser & preview
document.getElementById('chooseFileBtn').addEventListener('click', () => {
  document.getElementById('pImageFile').click();
});

document.getElementById('pImageFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  document.getElementById('imagePreviewContent').innerHTML = `<img src="${url}" alt="preview">`;
});

// Edit existing product
window.editProduct = async (id) => {
  try {
    const p = await adminApi('/api/products/' + id);
    document.getElementById('productId').value = p.id;
    document.getElementById('productModalTitle').textContent = 'Edit product';
    document.getElementById('pName').value = p.name;
    document.getElementById('pBrand').value = p.brand;
    document.getElementById('pCategory').value = p.category;
    document.getElementById('pPrice').value = p.price;
    document.getElementById('pStock').value = p.stock;
    document.getElementById('pRating').value = p.rating;
    document.getElementById('pDescription').value = p.description || '';
    document.getElementById('pImageEmoji').value = p.image && !p.image.startsWith('/uploads/') ? p.image : '';

    const preview = document.getElementById('imagePreviewContent');
    if (p.image && p.image.startsWith('/uploads/')) {
      preview.innerHTML = `<img src="${p.image}" alt="preview">`;
    } else {
      preview.textContent = p.image || '📦';
    }

    // Clear file input so we don't accidentally re-upload
    document.getElementById('pImageFile').value = '';

    productModal.classList.add('open');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Delete product
window.deleteProduct = async (id) => {
  if (!confirm('Delete this product? This cannot be undone.')) return;
  try {
    await adminApi('/api/admin/products/' + id, { method: 'DELETE' });
    showToast('Product deleted', 'success');
    loadProducts();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Submit form (Add / Edit)
productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('productId').value;
  const formData = new FormData(productForm);
  const isEdit = !!id;

  // Fallback for image emoji if no file uploaded
  const emoji = document.getElementById('pImageEmoji').value.trim();
  if (!formData.get('imageFile')?.size && emoji) {
    formData.set('image', emoji);
  } else if (!formData.get('imageFile')?.size && !emoji) {
    formData.set('image', '📦');
  }
  formData.delete('id'); // don't send ID in body

  const btn = document.getElementById('saveProductBtn');
  const orig = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving…';

  try {
    if (isEdit) {
      await adminApi('/api/admin/products/' + id, { method: 'PUT', body: formData });
      showToast('Product updated', 'success');
    } else {
      await adminApi('/api/admin/products', { method: 'POST', body: formData });
      showToast('Product added', 'success');
    }
    productModal.classList.remove('open');
    loadProducts();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = orig;
  }
});

// ============================================================
// ORDERS TAB
// ============================================================
let allOrdersCache = [];

async function loadOrders() {
  try {
    allOrdersCache = await adminApi('/api/admin/orders');
    renderOrdersTable(allOrdersCache);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderOrdersTable(orders) {
  const wrap = document.getElementById('ordersTable');
  if (!orders.length) {
    wrap.innerHTML = `<div class="admin-empty"><i class="fas fa-shopping-bag"></i>No orders yet</div>`;
    return;
  }
  
  wrap.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Order</th><th>Customer</th><th>Items Ordered</th>
          <th>Total</th><th>Status</th><th>Notify Customer</th><th>Date</th>
        </tr>
      </thead>
      <tbody>
        ${orders.slice().sort((a, b) => b.id - a.id).map(o => {
          
          // Generate the WhatsApp Link for this specific order
          const phone = o.customer?.phone || '';
          const cleanPhone = phone.replace(/\D/g, ''); // Remove non-digits
          const msg = `Hello ${o.customer?.name}, your order #${o.id} from Cyberspace Cafe is now ${o.status.toUpperCase()}! Total: Ksh ${o.total.toLocaleString()}. Thank you for shopping with us.`;
          const waLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;

          return `
          <tr>
            <td><strong>#${o.id}</strong></td>
            <td>
              <strong>${o.customer?.name || '—'}</strong>
              <small style="display:block;color:var(--gray);">${o.customer?.email || ''}</small>
              <small style="display:block;color:var(--gray);">${o.customer?.phone || ''}</small>
            </td>
            <td>
              <!-- LISTS ACTUAL PRODUCTS -->
              ${(o.items || []).map(item => `
                <div style="font-size:0.85rem; margin-bottom:4px; line-height:1.3;">
                  <span style="font-weight:700; color:var(--primary);">${item.qty}x</span> 
                  ${item.name}
                </div>
              `).join('')}
            </td>
            <td><strong>${money(o.total)}</strong></td>
            <td>
              <select class="status-select" data-order-id="${o.id}" onchange="updateOrderStatus(${o.id}, this.value)">
                ${['pending','paid','shipped','delivered','cancelled'].map(s => `
                  <option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>
                `).join('')}
              </select>
            </td>
            <td>
              <!-- WHATSAPP NOTIFICATION BUTTON -->
              <a href="${waLink}" target="_blank" class="icon-btn" style="background:#25D366; color:#fff; text-decoration:none; display:inline-flex; align-items:center; gap:6px; padding:8px 12px; font-weight:600;" title="Send WhatsApp Message">
                <i class="fab fa-whatsapp" style="font-size:1.1rem;"></i> Notify
              </a>
            </td>
            <td style="color:var(--gray);font-size:0.8rem;">${fmtDate(o.createdAt)}</td>
          </tr>
        `}).join('')}
      </tbody>
    </table>`;
}

window.updateOrderStatus = async (id, status) => {
  try {
    await adminApi('/api/admin/orders/' + id, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    showToast(`Order #${id} → ${status}`, 'success');
    loadOrders();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

document.getElementById('orderStatusFilter').addEventListener('change', (e) => {
  const filter = e.target.value;
  const filtered = filter ? allOrdersCache.filter(o => o.status === filter) : allOrdersCache;
  renderOrdersTable(filtered);
});

// ============================================================
// BOOKINGS TAB
// ============================================================
async function loadBookings() {
  try {
    const bookings = await adminApi('/api/admin/bookings');
    renderBookingsTable(bookings);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderBookingsTable(bookings) {
  const wrap = document.getElementById('bookingsTable');
  if (!bookings.length) {
    wrap.innerHTML = `<div class="admin-empty"><i class="fas fa-calendar"></i>No bookings yet</div>`;
    return;
  }
  
  wrap.innerHTML = `
    <table class="admin-table">
      <thead>
        <tr>
          <th>Name</th><th>Phone</th><th>Service</th>
          <th>Date</th><th>Status</th><th>Notes</th>
        </tr>
      </thead>
      <tbody>
        ${bookings.slice().sort((a, b) => b.id - a.id).map(b => `
          <tr>
            <td><strong>${b.name}</strong></td>
            <td>${b.phone}</td>
            <td>${b.service}</td>
            <td>${b.date}</td>
            <td>
              <select class="status-select" onchange="updateBookingStatus(${b.id}, this.value)">
                ${['pending','confirmed','completed','cancelled'].map(s => `
                  <option value="${s}" ${b.status === s ? 'selected' : ''}>${s}</option>
                `).join('')}
              </select>
            </td>
            <td style="color:var(--gray);font-size:0.82rem;max-width:200px;">${b.notes || '—'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;
}

window.updateBookingStatus = async (id, status) => {
  try {
    await adminApi('/api/admin/bookings/' + id, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    showToast(`Booking #${id} → ${status}`, 'success');
    loadBookings();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  loadDashboard();
});