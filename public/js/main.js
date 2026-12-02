// ============================================================
// Cyberspace Cafe — Shared Utilities
// Handles: Cart localStorage, API fetch helper, Toasts,
//          Booking Form logic, and Mobile Menu Toggle.
// ============================================================

const CART_KEY = 'cyberspace_cart';

// ---------- Cart utilities ----------
function getCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch { return []; }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateCartCount();
}

function addToCart(product, qty = 1) {
  const cart = getCart();
  const existing = cart.find(i => i.id === product.id);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({
      id: product.id, name: product.name, price: product.price,
      image: product.image, brand: product.brand, qty
    });
  }
  saveCart(cart);
  showToast(`${product.name} added to cart`, 'success');
}

function updateCartCount() {
  const el = document.getElementById('cartCount');
  if (!el) return;
  const count = getCart().reduce((s, i) => s + i.qty, 0);
  el.textContent = count;
  el.style.display = count > 0 ? 'flex' : 'none';
}

// ---------- Toast Notifications ----------
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast show ${type}`;
  clearTimeout(window._toastT);
  window._toastT = setTimeout(() => toast.classList.remove('show'), 3000);
}

// ---------- API Fetch Helper ----------
async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts
  });
  if (!res.ok) throw new Error((await res.json()).error || 'Request failed');
  return res.json();
}

// ============================================================
// BOOKING FORM LOGIC
// ============================================================
async function loadBookingServices() {
  const sel = document.getElementById('serviceSelect');
  if (!sel) return; // Exit if not on the homepage
  
  try {
    const services = await api('/api/services');
    sel.innerHTML = '<option value="">Select a service…</option>';
    services.forEach(s => {
      sel.innerHTML += `
        <option value="${s.name}">
          ${s.name} — Ksh ${s.price} (${s.duration})
        </option>
      `;
    });
  } catch (e) { 
    console.error('Failed to load services:', e);
    sel.innerHTML = '<option value="">Error loading services</option>';
  }
}

// Init on page load
document.addEventListener('DOMContentLoaded', () => {
  updateCartCount();
  loadBookingServices();

  const bookingForm = document.getElementById('bookingForm');
  if (bookingForm) {
    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(bookingForm).entries());
      try {
        await api('/api/bookings', { method: 'POST', body: JSON.stringify(data) });
        showToast("Booking request sent! We'll contact you shortly.", 'success');
        bookingForm.reset();
      } catch (err) {
        showToast('Booking failed. Please try again.', 'error');
        console.error(err);
      }
    });
  }

  // ---------- Mobile Menu Toggle ----------
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const navLinks = document.getElementById('navLinks');
  
  if (mobileMenuBtn && navLinks) {
    mobileMenuBtn.addEventListener('click', (e) => {
      e.preventDefault(); // Prevents any weird default button behavior
      navLinks.classList.toggle('show');
    });
  }
});