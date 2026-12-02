// ============================================================
// Cyberspace Cafe — Checkout page logic
// ============================================================

const checkoutForm = document.getElementById('checkoutForm');
const checkoutSummary = document.getElementById('checkoutSummary');
const emptyCartEl = document.getElementById('emptyCart');
const summaryItemsEl = document.getElementById('summaryItems');
const placeOrderBtn = document.getElementById('placeOrderBtn');
const successModal = document.getElementById('successModal');

let currentCart = [];
let deliveryFee = 200; // Standard Ksh

// ---------- Init ----------
document.addEventListener('DOMContentLoaded', () => {
  // Read from localStorage (handled by main.js)
  currentCart = getCart();
  updateCartCount();

  // If cart is completely empty, hide the form and show empty message
  if (!currentCart || currentCart.length === 0) {
    if(emptyCartEl) emptyCartEl.style.display = 'block';
    if(checkoutForm) checkoutForm.style.display = 'none';
    if(checkoutSummary) checkoutSummary.style.display = 'none';
    return;
  }

  // Otherwise, make sure everything is visible
  if(emptyCartEl) emptyCartEl.style.display = 'none';
  if(checkoutForm) checkoutForm.style.display = 'block';
  if(checkoutSummary) checkoutSummary.style.display = 'block';

  renderOrderSummary();
  attachDeliveryListeners();
});

// ---------- Render order summary ----------
function renderOrderSummary() {
  if (!summaryItemsEl) return;

  summaryItemsEl.innerHTML = currentCart.map(item => {
    // Check if it's an uploaded image or emoji
    let imgHTML = '';
    if (item.image && item.image.startsWith('/uploads/')) {
      imgHTML = `<img src="${item.image}" alt="${item.name}" style="width:100%; height:100%; object-fit:cover; border-radius:10px;">`;
    } else {
      imgHTML = item.image || '📦';
    }

    return `
      <div class="summary-item">
        <div class="summary-item-img">
          ${imgHTML}
          <span class="summary-item-qty">${item.qty}</span>
        </div>
        <div class="summary-item-info">
          <h5>${item.name}</h5>
          <p>${item.brand}</p>
        </div>
        <div class="summary-item-price">Ksh ${(item.price * item.qty).toLocaleString()}</div>
      </div>
    `;
  }).join('');

  recalcTotals();
}

// ---------- Compute totals ----------
function recalcTotals() {
  const subtotal = currentCart.reduce((s, i) => s + i.price * i.qty, 0);
  const tax = 0; 
  const total = subtotal + deliveryFee + tax;

  document.getElementById('sumSubtotal').textContent = `Ksh ${subtotal.toLocaleString()}`;
  document.getElementById('sumDelivery').textContent = deliveryFee === 0 ? 'FREE' : `Ksh ${deliveryFee.toLocaleString()}`;
  document.getElementById('sumTax').textContent = `Ksh ${tax.toLocaleString()}`;
  document.getElementById('sumTotal').textContent = `Ksh ${total.toLocaleString()}`;
}

// ---------- Delivery options ----------
function attachDeliveryListeners() {
  document.querySelectorAll('input[name="delivery"]').forEach(radio => {
    radio.addEventListener('change', () => {
      const val = document.querySelector('input[name="delivery"]:checked').value;
      if (val === 'pickup') deliveryFee = 0;
      else if (val === 'express') deliveryFee = 500;
      else deliveryFee = 200; // Standard
      recalcTotals();
    });
  });
}

// ---------- Place order ----------
placeOrderBtn?.addEventListener('click', async () => {
  // Validate form using native HTML5 validation
  if (!checkoutForm.checkValidity()) {
    checkoutForm.reportValidity();
    return;
  }

  const formData = Object.fromEntries(new FormData(checkoutForm).entries());

  const customer = {
    name: formData.name,
    email: formData.email,
    phone: formData.phone,
    address: formData.address,
    city: formData.city,
    state: formData.state || '',
    zip: formData.zip || '',
    country: formData.country,
    notes: formData.notes || '',
    deliveryMethod: formData.delivery,
    paymentMethod: formData.payment
  };

  const subtotal = currentCart.reduce((s, i) => s + i.price * i.qty, 0);
  const tax = 0;
  const total = subtotal + deliveryFee + tax;

  // Loading state
  placeOrderBtn.disabled = true;
  placeOrderBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Placing order…';

  try {
    const res = await api('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        customer: customer,
        items: currentCart,
        subtotal: subtotal,
        delivery: deliveryFee,
        tax: tax,
        total: total
      })
    });

    // Clear cart
    localStorage.removeItem('cyberspace_cart');
    updateCartCount();

    // Show success modal
    if (successModal) {
      document.getElementById('orderIdDisplay').textContent = `#${res.order.id}`;
      document.getElementById('orderEmail').textContent = customer.email;
      successModal.classList.add('open');
    }

    showToast('Order placed successfully!', 'success');
  } catch (err) {
    console.error(err);
    placeOrderBtn.disabled = false;
    placeOrderBtn.innerHTML = '<i class="fas fa-lock"></i> Place order';
    showToast(err.message || 'Could not place order. Please try again.', 'error');
  }
});