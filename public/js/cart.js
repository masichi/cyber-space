// ============================================================
// Cyberspace Cafe — Cart page logic
// Handles: cart rendering, quantity changes, removal,
//          order summary, and redirect to checkout.html
// ============================================================

const cartContainer = document.getElementById('cartItemsContainer');
const summaryBox = document.getElementById('summaryBox');
const summaryRows = document.getElementById('summaryRows');
const checkoutBtn = document.getElementById('checkoutBtn');

// ---------- Render cart ----------
function renderCart() {
  // Uses getCart() from main.js
  const cart = getCart();

  // Empty state
  if (!cart.length) {
    cartContainer.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-shopping-cart"></i>
        <p>Your cart is empty.</p>
        <a href="shop.html" class="btn btn-primary" style="margin-top:16px;">
          <i class="fas fa-store"></i> Browse products
        </a>
      </div>`;
    if (summaryBox) summaryBox.style.display = 'none';
    return;
  }

  // Show summary
  if (summaryBox) summaryBox.style.display = 'block';

  // Render items
  cartContainer.innerHTML = cart.map(item => {
    // Handle image display (uploads vs emoji)
    let imgHTML = '';
    if (item.image && item.image.startsWith('/uploads/')) {
      imgHTML = `<img src="${item.image}" alt="${item.name}" style="width:100%; height:100%; object-fit:cover; border-radius:10px;">`;
    } else {
      imgHTML = item.image || '📦';
    }

    return `
    <div class="cart-item">
      <div class="cart-item-img">${imgHTML}</div>
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <p>${item.brand} • Ksh ${item.price.toLocaleString()} each</p>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="changeQty(${item.id}, -1)" aria-label="Decrease quantity">−</button>
        <span aria-live="polite">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty(${item.id}, 1)" aria-label="Increase quantity">+</button>
      </div>
      <div class="cart-item-price">Ksh ${(item.price * item.qty).toLocaleString()}</div>
      <button class="remove-btn" onclick="removeItem(${item.id})" aria-label="Remove item">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `}).join('');

  renderSummary(cart);
}

// ---------- Render summary ----------
function renderSummary(cart) {
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  
  const shipping = 0; // Free shipping for cart summary (calculated later in checkout)
  const tax = 0;
  const total = subtotal + shipping + tax;

  summaryRows.innerHTML = `
    <div class="summary-row">
      <span>Subtotal</span>
      <span>Ksh ${subtotal.toLocaleString()}</span>
    </div>
    <div class="summary-row">
      <span>Shipping</span>
      <span style="color:var(--success);font-weight:600;">Calculated at checkout</span>
    </div>
    <div class="summary-row total">
      <span>Total</span>
      <span>Ksh ${total.toLocaleString()}</span>
    </div>
  `;
}

// ---------- Change quantity ----------
function changeQty(id, delta) {
  const cart = getCart();
  const item = cart.find(i => i.id === id);
  if (!item) return;

  item.qty += delta;

  if (item.qty <= 0) {
    // Remove item entirely
    const updated = cart.filter(i => i.id !== id);
    saveCart(updated);
    renderCart();
    showToast('Item removed from cart', 'success');
    return;
  }

  saveCart(cart);
  renderCart();
}

// ---------- Remove item ----------
function removeItem(id) {
  const cart = getCart();
  const item = cart.find(i => i.id === id);
  const updated = cart.filter(i => i.id !== id);

  saveCart(updated);
  renderCart();

  if (item) {
    showToast(`${item.name} removed`, 'success');
  }
}

// ---------- Checkout redirect ----------
checkoutBtn?.addEventListener('click', () => {
  const cart = getCart();
  if (!cart.length) {
    showToast('Your cart is empty', 'error');
    return;
  }
  
  // FIXED: Explicitly point to checkout.html
  window.location.href = 'checkout.html';
});

// ---------- Init on page load ----------
document.addEventListener('DOMContentLoaded', () => {
  renderCart();
  updateCartCount();
});