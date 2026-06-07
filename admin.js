let products = [];
let selectedImage = "";
let selectedFile = null;
let settings = { ...ElectroData.DEFAULT_SETTINGS };

const loginPanel = document.getElementById("loginPanel");
const adminPanel = document.getElementById("adminPanel");
const adminPassword = document.getElementById("adminPassword");
const loginBtn = document.getElementById("loginBtn");
const loginError = document.getElementById("loginError");
const logoutBtn = document.getElementById("logoutBtn");

const productForm = document.getElementById("productForm");
const formTitle = document.getElementById("formTitle");
const productId = document.getElementById("productId");
const nameInput = document.getElementById("name");
const categoryInput = document.getElementById("category");
const priceInput = document.getElementById("price");
const oldPriceInput = document.getElementById("oldPrice");
const stockInput = document.getElementById("stock");
const statusInput = document.getElementById("status");
const descriptionInput = document.getElementById("description");
const detailsInput = document.getElementById("details");
const imageInput = document.getElementById("image");
const imageFile = document.getElementById("imageFile");
const imagePreview = document.getElementById("imagePreview");
const imagePreviewBox = document.querySelector(".image-preview-box");
const resetFormBtn = document.getElementById("resetFormBtn");
const adminProductList = document.getElementById("adminProductList");
const adminSearch = document.getElementById("adminSearch");
const exportBtn = document.getElementById("exportBtn");
const importInput = document.getElementById("importInput");

const settingStoreName = document.getElementById("settingStoreName");
const settingWhatsapp = document.getElementById("settingWhatsapp");
const saveSettingsBtn = document.getElementById("saveSettingsBtn");

function isLogged() {
  return sessionStorage.getItem("electro_admin_logged") === "true";
}

function showAdmin() {
  loginPanel.classList.add("hidden");
  adminPanel.classList.remove("hidden");
  loadSettingsForm();
  renderAdminProducts();
}

function showLogin() {
  loginPanel.classList.remove("hidden");
  adminPanel.classList.add("hidden");
}

function login() {
  if (adminPassword.value === "smart2026") {
    sessionStorage.setItem("electro_admin_logged", "true");
    showAdmin();
  } else {
    loginError.classList.remove("hidden");
  }
}

function logout() {
  sessionStorage.removeItem("electro_admin_logged");
  showLogin();
}

function loadSettingsForm() {
  settingStoreName.value = settings.storeName || "ELECTRO SMART";
  settingWhatsapp.value = settings.whatsapp || "+59170000000";
}

async function saveStoreSettings() {
  saveSettingsBtn.disabled = true;
  saveSettingsBtn.textContent = "Guardando...";
  try {
    settings = await ElectroData.saveSettings({
      storeName: settingStoreName.value.trim() || "ELECTRO SMART",
      whatsapp: settingWhatsapp.value.trim() || "+59170000000"
    });
    alert(ElectroData.mode === "firebase" ? "Configuración guardada en Firebase." : "Configuración guardada solo en este navegador. Configura Firebase para guardarla online.");
  } catch (error) {
    console.error(error);
    alert("No se pudo guardar la configuración.");
  } finally {
    saveSettingsBtn.disabled = false;
    saveSettingsBtn.textContent = "Guardar configuración";
  }
}

function renderAdminProducts() {
  const query = adminSearch.value.trim().toLowerCase();
  const list = products.filter(p => `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(query));

  if (!list.length) {
    adminProductList.innerHTML = `<p style="color:var(--muted);">No hay productos para mostrar.</p>`;
    return;
  }

  adminProductList.innerHTML = list.map(product => {
    const img = ElectroData.productImage(product);
    const name = ElectroData.escapeHtml(product.name);
    const category = ElectroData.escapeHtml(product.category);
    const status = ElectroData.escapeHtml(product.status);
    return `
      <div class="admin-product">
        ${img ? `<img src="${ElectroData.escapeHtml(img)}" alt="${name}">` : `<div style="width:88px;height:78px;border-radius:14px;display:grid;place-items:center;background:rgba(185,231,70,.12);">⚡</div>`}
        <div>
          <h3>${name}</h3>
          <p>${category} • ${ElectroData.formatPrice(product.price)} • Stock: ${ElectroData.escapeHtml(product.stock)} • ${status}</p>
        </div>
        <div class="admin-product-actions">
          <button class="small-btn edit-btn" onclick="editProduct('${ElectroData.escapeHtml(product.id)}')">Editar</button>
          <button class="small-btn delete-btn" onclick="deleteProduct('${ElectroData.escapeHtml(product.id)}')">Eliminar</button>
        </div>
      </div>
    `;
  }).join("");
}

function resetForm() {
  productForm.reset();
  productId.value = "";
  selectedImage = "";
  selectedFile = null;
  imageFile.value = "";
  formTitle.textContent = "Nuevo producto";
  imagePreview.removeAttribute("src");
  imagePreviewBox.classList.remove("has-image");
}

function updatePreview(src) {
  if (src) {
    imagePreview.src = src;
    imagePreviewBox.classList.add("has-image");
  } else {
    imagePreview.removeAttribute("src");
    imagePreviewBox.classList.remove("has-image");
  }
}

function productFromForm(imageUrl) {
  return {
    id: productId.value || ElectroData.generateId(),
    name: nameInput.value.trim().toUpperCase(),
    category: categoryInput.value.trim(),
    price: Number(priceInput.value || 0),
    oldPrice: oldPriceInput.value ? Number(oldPriceInput.value) : "",
    stock: Number(stockInput.value || 0),
    status: statusInput.value,
    description: descriptionInput.value.trim(),
    details: detailsInput.value.trim(),
    image: imageUrl || selectedImage || imageInput.value.trim(),
    createdAtLocal: productId.value ? (products.find(p => p.id === productId.value)?.createdAtLocal || Date.now()) : Date.now()
  };
}

async function saveProduct(e) {
  e.preventDefault();
  const submitBtn = productForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = "Guardando...";

  try {
    let imageUrl = selectedImage || imageInput.value.trim();
    if (selectedFile) {
      submitBtn.textContent = "Subiendo imagen...";
      imageUrl = await ElectroData.uploadImageFile(selectedFile);
    }

    const product = productFromForm(imageUrl);
    await ElectroData.upsertProduct(product);

    if (ElectroData.mode !== "firebase") {
      products = await ElectroData.getProducts();
      renderAdminProducts();
      alert("Producto guardado solo en este navegador. Para que se vea online, pega tu configuración Firebase en firebase-config.js.");
    } else {
      alert("Producto guardado en Firebase. La tienda pública se actualizará automáticamente.");
    }

    resetForm();
  } catch (error) {
    console.error(error);
    alert("No se pudo guardar el producto. Revisa Firebase, Storage y las reglas de permisos.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Guardar producto";
  }
}

function editProduct(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  formTitle.textContent = "Editar producto";
  productId.value = product.id;
  nameInput.value = product.name;
  categoryInput.value = product.category;
  priceInput.value = product.price;
  oldPriceInput.value = product.oldPrice || "";
  stockInput.value = product.stock;
  statusInput.value = product.status;
  descriptionInput.value = product.description;
  detailsInput.value = product.details || "";
  imageInput.value = product.image && product.image.startsWith("http") ? product.image : "";
  selectedImage = product.image || "";
  selectedFile = null;
  imageFile.value = "";
  updatePreview(product.image);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteProduct(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  if (!confirm(`¿Eliminar "${product.name}"?`)) return;

  try {
    await ElectroData.deleteProductById(id);
    if (ElectroData.mode !== "firebase") {
      products = await ElectroData.getProducts();
      renderAdminProducts();
    }
  } catch (error) {
    console.error(error);
    alert("No se pudo eliminar el producto.");
  }
}

async function exportProducts() {
  const data = {
    settings: await ElectroData.getSettings(),
    products
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "catalogo-electro-smart.json";
  a.click();
  URL.revokeObjectURL(url);
}

function importProducts(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(reader.result);
      let importedProducts = [];

      if (Array.isArray(data)) {
        importedProducts = data;
      } else if (Array.isArray(data.products)) {
        importedProducts = data.products;
        if (data.settings) {
          settings = await ElectroData.saveSettings({ ...settings, ...data.settings });
        }
      } else {
        throw new Error("Formato inválido");
      }

      await ElectroData.replaceProducts(importedProducts);
      products = await ElectroData.getProducts();
      loadSettingsForm();
      renderAdminProducts();
      alert(ElectroData.mode === "firebase" ? "Catálogo importado y guardado en Firebase." : "Catálogo importado solo en este navegador.");
    } catch (error) {
      console.error(error);
      alert("No se pudo importar el archivo. Revisa que sea un JSON válido.");
    }
  };
  reader.readAsText(file);
}

imageInput.addEventListener("input", () => {
  selectedImage = imageInput.value.trim();
  selectedFile = null;
  imageFile.value = "";
  updatePreview(selectedImage);
});

imageFile.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  selectedFile = file;
  selectedImage = "";
  imageInput.value = "";

  const reader = new FileReader();
  reader.onload = () => updatePreview(reader.result);
  reader.readAsDataURL(file);
});

loginBtn.addEventListener("click", login);
adminPassword.addEventListener("keydown", e => {
  if (e.key === "Enter") login();
});
logoutBtn.addEventListener("click", logout);
productForm.addEventListener("submit", saveProduct);
resetFormBtn.addEventListener("click", resetForm);
adminSearch.addEventListener("input", renderAdminProducts);
exportBtn.addEventListener("click", exportProducts);
importInput.addEventListener("change", e => {
  const file = e.target.files[0];
  if (file) importProducts(file);
});
saveSettingsBtn.addEventListener("click", saveStoreSettings);

async function initAdmin() {
  const connection = await ElectroData.initDataStore();
  products = await ElectroData.getProducts();
  settings = await ElectroData.getSettings();

  ElectroData.watchProducts(newProducts => {
    products = newProducts;
    renderAdminProducts();
  });

  ElectroData.watchSettings(newSettings => {
    settings = newSettings;
    loadSettingsForm();
  });

  if (connection.mode === "local") {
    console.warn(connection.message);
  }

  if (isLogged()) showAdmin();
  else showLogin();
}

window.editProduct = editProduct;
window.deleteProduct = deleteProduct;

initAdmin();
