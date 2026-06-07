let products = [];
let settings = { ...ElectroData.DEFAULT_SETTINGS };
let cart = JSON.parse(localStorage.getItem("electro_cart") || "[]");

const productGrid = document.getElementById("productGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const sortFilter = document.getElementById("sortFilter");
const cartCount = document.getElementById("cartCount");
const cartDrawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("overlay");
const openCartBtn = document.getElementById("openCartBtn");
const closeCartBtn = document.getElementById("closeCartBtn");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const sendOrderBtn = document.getElementById("sendOrderBtn");
const clearCartBtn = document.getElementById("clearCartBtn");
const emptyState = document.getElementById("emptyState");
const productModal = document.getElementById("productModal");
const modalBody = document.getElementById("modalBody");
const closeModalBtn = document.getElementById("closeModalBtn");

function initStoreInfo() {
  document.getElementById("storeName").textContent = settings.storeName;
  document.getElementById("footerStoreName").textContent = settings.storeName;
  document.getElementById("footerWhatsapp").textContent = `WhatsApp: ${settings.whatsapp}`;
  document.getElementById("whatsappHero").href = ElectroData.whatsappLink(`Hola, quiero cotizar productos de ${settings.storeName}.`, settings);
  document.getElementById("whatsappContact").href = ElectroData.whatsappLink(`Hola, quiero recibir información de productos eléctricos y electrónicos.`, settings);
}

function setupCategories() {
  const currentValue = categoryFilter.value || "todos";
  const categories = [...new Set(products.map(p => p.category).filter(Boolean))].sort();
  categoryFilter.innerHTML = `<option value="todos">Todas las categorías</option>` + categories.map(cat => `<option value="${ElectroData.escapeHtml(cat)}">${ElectroData.escapeHtml(cat)}</option>`).join("");
  categoryFilter.value = categories.includes(currentValue) ? currentValue : "todos";
}

function filteredProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  const sort = sortFilter.value;

  let list = products.filter(product => {
    const text = `${product.name} ${product.category} ${product.description} ${product.details}`.toLowerCase();
    const matchesQuery = !query || text.includes(query);
    const matchesCategory = category === "todos" || product.category === category;
    return matchesQuery && matchesCategory;
  });

  if (sort === "precio-asc") list.sort((a, b) => Number(a.price) - Number(b.price));
  if (sort === "precio-desc") list.sort((a, b) => Number(b.price) - Number(a.price));
  if (sort === "nombre") list.sort((a, b) => a.name.localeCompare(b.name));

  return list;
}

function renderProducts() {
  const list = filteredProducts();
  productGrid.innerHTML = list.map(product => {
    const img = ElectroData.productImage(product);
    const name = ElectroData.escapeHtml(product.name);
    const category = ElectroData.escapeHtml(product.category);
    const status = ElectroData.escapeHtml(product.status);
    const description = ElectroData.escapeHtml(product.description);
    return `
      <article class="product-card">
        <div class="product-image">
          ${img ? `<img src="${ElectroData.escapeHtml(img)}" alt="${name}">` : `<div class="fallback">⚡</div>`}
        </div>
        <div class="product-info">
          <div class="product-meta">
            <span class="category-pill">${category}</span>
            <span class="stock-pill">${status}</span>
          </div>
          <h3>${name}</h3>
          <p>${description}</p>
          <div class="price-row">
            <span class="price">${ElectroData.formatPrice(product.price)}</span>
            ${product.oldPrice ? `<span class="old-price">${ElectroData.formatPrice(product.oldPrice)}</span>` : ""}
          </div>
          <div class="card-actions">
            <button class="btn btn-light" onclick="openProductDetail('${ElectroData.escapeHtml(product.id)}')">Ver detalle</button>
            <button class="btn btn-primary" onclick="addToCart('${ElectroData.escapeHtml(product.id)}')">Agregar</button>
          </div>
        </div>
      </article>
    `;
  }).join("");

  emptyState.classList.toggle("hidden", list.length !== 0);
}

function openProductDetail(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  const img = ElectroData.productImage(product);
  const name = ElectroData.escapeHtml(product.name);
  const category = ElectroData.escapeHtml(product.category);
  const status = ElectroData.escapeHtml(product.status);
  const description = ElectroData.escapeHtml(product.description);
  const details = ElectroData.escapeHtml(product.details || "Sin detalles técnicos agregados.");

  modalBody.innerHTML = `
    <div class="modal-grid">
      <div>
        ${img ? `<img class="modal-img" src="${ElectroData.escapeHtml(img)}" alt="${name}">` : `<div class="modal-img" style="display:grid;place-items:center;font-size:5rem;">⚡</div>`}
      </div>
      <div>
        <span class="category-pill">${category}</span>
        <h2 style="margin-top:16px;">${name}</h2>
        <div class="price-row">
          <span class="price">${ElectroData.formatPrice(product.price)}</span>
          ${product.oldPrice ? `<span class="old-price">${ElectroData.formatPrice(product.oldPrice)}</span>` : ""}
        </div>
        <p style="color:var(--muted);line-height:1.7;">${description}</p>
        <h3>Características</h3>
        <div class="detail-list">${details}</div>
        <p style="margin-top:16px;color:var(--muted);"><strong>Stock:</strong> ${ElectroData.escapeHtml(product.stock)} unidades • <strong>Estado:</strong> ${status}</p>
        <button class="btn btn-primary full" onclick="addToCart('${ElectroData.escapeHtml(product.id)}'); closeProductDetail(); openCart();">Agregar al carrito</button>
      </div>
    </div>
  `;
  productModal.classList.remove("hidden");
}

function closeProductDetail() {
  productModal.classList.add("hidden");
}

function addToCart(id) {
  const product = products.find(p => p.id === id);
  if (!product || product.status === "Agotado") return alert("Este producto está agotado.");
  const item = cart.find(i => i.id === id);
  if (item) item.qty += 1;
  else cart.push({ id, qty: 1 });
  saveCart();
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
  renderCart();
}

function changeQty(id, qty) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += qty;
  if (item.qty <= 0) removeFromCart(id);
  saveCart();
  renderCart();
}

function saveCart() {
  localStorage.setItem("electro_cart", JSON.stringify(cart));
}

function renderCart() {
  const detailed = cart.map(item => {
    const product = products.find(p => p.id === item.id);
    return product ? { ...product, qty: item.qty } : null;
  }).filter(Boolean);

  cartCount.textContent = detailed.reduce((acc, item) => acc + item.qty, 0);
  const total = detailed.reduce((acc, item) => acc + Number(item.price || 0) * item.qty, 0);
  cartTotal.textContent = ElectroData.formatPrice(total);

  if (!detailed.length) {
    cartItems.innerHTML = `<p style="color:var(--muted);padding:20px;">Tu carrito está vacío.</p>`;
    return;
  }

  cartItems.innerHTML = detailed.map(item => {
    const img = ElectroData.productImage(item);
    const name = ElectroData.escapeHtml(item.name);
    return `
      <div class="cart-item">
        ${img ? `<img class="cart-item-img" src="${ElectroData.escapeHtml(img)}" alt="${name}">` : `<div class="cart-item-img" style="display:grid;place-items:center;">⚡</div>`}
        <div>
          <h4>${name}</h4>
          <span>${ElectroData.formatPrice(item.price)} x ${item.qty}</span>
          <div class="qty-controls">
            <button onclick="changeQty('${ElectroData.escapeHtml(item.id)}', -1)">−</button>
            <strong>${item.qty}</strong>
            <button onclick="changeQty('${ElectroData.escapeHtml(item.id)}', 1)">+</button>
            <button class="small-btn delete-btn" onclick="removeFromCart('${ElectroData.escapeHtml(item.id)}')">Quitar</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

function openCart() {
  cartDrawer.classList.add("open");
  overlay.classList.add("show");
}

function closeCart() {
  cartDrawer.classList.remove("open");
  overlay.classList.remove("show");
}

function sendOrder() {
  const detailed = cart.map(item => {
    const product = products.find(p => p.id === item.id);
    return product ? { ...product, qty: item.qty } : null;
  }).filter(Boolean);

  if (!detailed.length) return alert("Tu carrito está vacío.");

  const total = detailed.reduce((acc, item) => acc + Number(item.price || 0) * item.qty, 0);
  const lines = detailed.map(item => `• ${item.name} | Cantidad: ${item.qty} | Precio: ${ElectroData.formatPrice(item.price)} | Subtotal: ${ElectroData.formatPrice(Number(item.price) * item.qty)}`).join("\n");
  const message = `Hola, quiero hacer este pedido:\n\n${lines}\n\nTotal aproximado: ${ElectroData.formatPrice(total)}\n\nPor favor confirmen disponibilidad.`;
  window.open(ElectroData.whatsappLink(message, settings), "_blank");
}

function refreshStore() {
  setupCategories();
  renderProducts();
  renderCart();
  initStoreInfo();
}

function showLoading() {
  productGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><h3>Cargando catálogo...</h3><p>Conectando con la base de datos.</p></div>`;
}

async function initApp() {
  showLoading();
  const connection = await ElectroData.initDataStore();
  products = await ElectroData.getProducts();
  settings = await ElectroData.getSettings();
  refreshStore();

  ElectroData.watchProducts(newProducts => {
    products = newProducts;
    refreshStore();
  }, () => alert("No se pudo actualizar el catálogo en tiempo real."));

  ElectroData.watchSettings(newSettings => {
    settings = newSettings;
    initStoreInfo();
  });

  if (connection.mode === "local") {
    console.warn(connection.message);
  }
}

searchInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);
sortFilter.addEventListener("change", renderProducts);
openCartBtn.addEventListener("click", openCart);
closeCartBtn.addEventListener("click", closeCart);
overlay.addEventListener("click", closeCart);
sendOrderBtn.addEventListener("click", sendOrder);
clearCartBtn.addEventListener("click", () => {
  cart = [];
  saveCart();
  renderCart();
});
closeModalBtn.addEventListener("click", closeProductDetail);
productModal.addEventListener("click", e => {
  if (e.target === productModal) closeProductDetail();
});

window.openProductDetail = openProductDetail;
window.closeProductDetail = closeProductDetail;
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.changeQty = changeQty;
window.openCart = openCart;

initApp();
