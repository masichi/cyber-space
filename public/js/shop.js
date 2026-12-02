// ============================================================
// Cyberspace Cafe — Shop page logic
// Handles: fetching products, filtering, sorting, and adding to cart
// ============================================================

let allProducts = [];
let activeCategory = 'All';

const grid = document.getElementById('productsGrid');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const chips = document.querySelectorAll('#filterChips .chip');

// ---------- Fetch products from API ----------
async function loadProducts() {
  try {
    allProducts = await api('/api/products');
    renderProducts();
  } catch (e) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><i class="fas fa-exclamation-triangle"></i><p>Failed to load products. Please try again later.</p></div>`;
  }
}

// ---------- Apply filters and sorting ----------
function getFiltered() {
  let list = [...allProducts];
  
  // Category filter
  if (activeCategory !== 'All') {
    list = list.filter(p => p.category === activeCategory);
  }
  
  // Search filter
  const q = searchInput.value.trim().toLowerCase();
  if (q) {
    list = list.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  }
  
  // Sorting
  const sort = sortSelect.value;
  if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
  else if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
  else if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
  
  return list;
}

// ---------- Generate star rating HTML ----------
function stars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  let out = '';
  for (let i = 0; i < full; i++) out += '<i class="fas fa-star"></i>';
  if (half) out += '<i class="fas fa-star-half-alt"></i>';
  for (let i = full + (half ? 1 : 0); i < 5; i++) out += '<i class="far fa-star"></i>';
  return out;
}

// ---------- Render products grid ----------
function renderProducts() {
  const list = getFiltered();
  
  if (!list.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><i class="fas fa-box-open"></i><p>No products match your filters.</p></div>`;
    return;
  }
  
  grid.innerHTML = list.map(p => {
    // Determine if image is a URL/path or an emoji
    let imageHTML = '';
    if (p.image && p.image.startsWith('/uploads/')) {
      // Render uploaded image
      imageHTML = `<img src="${p.image}" alt="${p.name}" style="width:100%; height:100%; object-fit:cover; border-radius:16px;">`;
    } else {
      // Render emoji or default
      imageHTML = p.image || '📦';
    }

    return `
    <div class="product-card">
      <div class="product-image">${imageHTML}</div>
      <div class="product-brand">${p.brand}</div>
      <div class="product-name">${p.name}</div>
      <div class="product-rating">${stars(p.rating)} <span>(${p.rating})</span></div>
      <div class="product-stock ${p.stock === 0 ? 'stock-out' : ''}">
        ${p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`}
      </div>
      <div class="product-price">Ksh ${p.price.toLocaleString()}</div>
      <div class="product-actions">
        <button class="btn btn-primary btn-sm btn-block" ${p.stock === 0 ? 'disabled' : ''} onclick='addToCart(${JSON.stringify(p).replace(/'/g, "&apos;")})'>
          <i class="fas fa-cart-plus"></i> Add to cart
        </button>
      </div>
    </div>
  `}).join('');
}

// ---------- Event Listeners ----------
chips.forEach(c => c.addEventListener('click', () => {
  chips.forEach(x => x.classList.remove('active'));
  c.classList.add('active');
  activeCategory = c.dataset.cat;
  renderProducts();
}));

searchInput.addEventListener('input', renderProducts);
sortSelect.addEventListener('change', renderProducts);

// ---------- Init on page load ----------
document.addEventListener('DOMContentLoaded', () => {
  // Read category from URL if present
  const params = new URLSearchParams(window.location.search);
  const cat = params.get('category');
  if (cat) {
    const chip = [...chips].find(c => c.dataset.cat === cat);
    if (chip) { 
      chips.forEach(x => x.classList.remove('active')); 
      chip.classList.add('active'); 
      activeCategory = cat; 
    }
  }
  
  // Load products from server
  loadProducts();
});