const DEFAULT_SETTINGS = {
  storeName: "ELECTRO SMART",
  whatsapp: "+59174326001"
};

const DEFAULT_PRODUCTS = [
  {
    id: "cargador-rapido-48v",
    name: "CARGADOR RÁPIDO 48V",
    category: "Cargadores",
    price: 180,
    oldPrice: 220,
    stock: 12,
    status: "Disponible",
    description: "Cargador compacto para equipos eléctricos de 48V. Ideal para uso diario, fácil de transportar y conectar.",
    details: "Voltaje: 48V\nEntrada: 220V\nUso recomendado: baterías compatibles de equipos eléctricos\nIncluye indicador LED de carga",
    image: "",
    createdAtLocal: 1
  },
  {
    id: "multimetro-digital-profesional",
    name: "MULTÍMETRO DIGITAL PROFESIONAL",
    category: "Herramientas",
    price: 95,
    oldPrice: 120,
    stock: 8,
    status: "Disponible",
    description: "Herramienta esencial para medir voltaje, continuidad y resistencia en trabajos de electricidad y electrónica.",
    details: "Pantalla digital\nMedición de voltaje DC/AC\nMedición de resistencia\nFunción de continuidad",
    image: "",
    createdAtLocal: 2
  },
  {
    id: "cable-electrico-reforzado",
    name: "CABLE ELÉCTRICO REFORZADO",
    category: "Cables",
    price: 6,
    oldPrice: "",
    stock: 60,
    status: "Disponible",
    description: "Cable resistente para instalaciones eléctricas, reparaciones y conexiones seguras.",
    details: "Venta por metro\nMaterial resistente\nUso doméstico y técnico\nConsultar calibre disponible",
    image: "",
    createdAtLocal: 3
  },
  {
    id: "foco-led-alta-potencia",
    name: "FOCO LED ALTA POTENCIA",
    category: "Iluminación",
    price: 28,
    oldPrice: 35,
    stock: 30,
    status: "Disponible",
    description: "Foco LED eficiente con buena iluminación y bajo consumo para hogares, oficinas o negocios.",
    details: "Luz blanca\nBajo consumo\nRosca estándar\nAlta duración",
    image: "",
    createdAtLocal: 4
  },
  {
    id: "extension-multiple-con-proteccion",
    name: "EXTENSIÓN MÚLTIPLE CON PROTECCIÓN",
    category: "Seguridad",
    price: 75,
    oldPrice: "",
    stock: 15,
    status: "Pocas unidades",
    description: "Extensión práctica para conectar varios equipos con mayor protección y orden.",
    details: "Múltiples entradas\nBotón de encendido\nCable resistente\nIdeal para casa, oficina o taller",
    image: "",
    createdAtLocal: 5
  },
  {
    id: "sensor-de-movimiento",
    name: "SENSOR DE MOVIMIENTO",
    category: "Automatización",
    price: 65,
    oldPrice: 80,
    stock: 10,
    status: "Disponible",
    description: "Sensor para automatizar luces o sistemas eléctricos, ideal para ahorro y comodidad.",
    details: "Detección de movimiento\nUso interior\nCompatible con sistemas de iluminación\nFácil instalación",
    image: "",
    createdAtLocal: 6
  }
];

const LOCAL_PRODUCTS_KEY = "electro_products";
const LOCAL_SETTINGS_KEY = "electro_settings";

let db = null;
let storage = null;
let firebaseMode = false;
let lastSettings = { ...DEFAULT_SETTINGS };
let lastMode = "local";

function firebaseConfigIsReady() {
  const config = window.FIREBASE_CONFIG || {};
  const required = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
  return required.every(key => {
    const value = String(config[key] || "").trim();
    return value && !value.includes("PEGA_AQUI") && !value.includes("YOUR_");
  });
}

function localGetProducts() {
  const saved = localStorage.getItem(LOCAL_PRODUCTS_KEY);
  if (!saved) {
    localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(DEFAULT_PRODUCTS));
    return [...DEFAULT_PRODUCTS];
  }
  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_PRODUCTS];
  } catch {
    localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(DEFAULT_PRODUCTS));
    return [...DEFAULT_PRODUCTS];
  }
}

function localSaveProducts(products) {
  localStorage.setItem(LOCAL_PRODUCTS_KEY, JSON.stringify(products));
}

function localGetSettings() {
  const saved = localStorage.getItem(LOCAL_SETTINGS_KEY);
  if (!saved) {
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
    return { ...DEFAULT_SETTINGS };
  }
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
  } catch {
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
    return { ...DEFAULT_SETTINGS };
  }
}

function localSaveSettings(settings) {
  localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
}

function cleanProduct(product) {
  return {
    id: String(product.id || generateId()),
    name: String(product.name || "").trim().toUpperCase(),
    category: String(product.category || "").trim(),
    price: Number(product.price || 0),
    oldPrice: product.oldPrice === "" || product.oldPrice === null || product.oldPrice === undefined ? "" : Number(product.oldPrice || 0),
    stock: Number(product.stock || 0),
    status: String(product.status || "Disponible"),
    description: String(product.description || "").trim(),
    details: String(product.details || "").trim(),
    image: String(product.image || "").trim(),
    createdAtLocal: product.createdAtLocal || Date.now()
  };
}

function sortProducts(products) {
  return [...products].sort((a, b) => {
    const av = Number(a.createdAtLocal || 0);
    const bv = Number(b.createdAtLocal || 0);
    return bv - av;
  });
}

function generateId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `producto-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function safeFileName(name) {
  return String(name || "imagen")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase();
}

async function initDataStore() {
  if (!firebaseConfigIsReady() || typeof firebase === "undefined") {
    firebaseMode = false;
    lastMode = "local";
    lastSettings = localGetSettings();
    localGetProducts();
    return { mode: "local", message: "Firebase no está configurado. Se usará localStorage." };
  }

  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(window.FIREBASE_CONFIG);
    }
    db = firebase.firestore();
    storage = firebase.storage();
    firebaseMode = true;
    lastMode = "firebase";
    await seedFirebaseIfEmpty();
    lastSettings = await getSettings();
    return { mode: "firebase", message: "Firebase conectado correctamente." };
  } catch (error) {
    console.error("No se pudo conectar Firebase:", error);
    firebaseMode = false;
    lastMode = "local";
    lastSettings = localGetSettings();
    localGetProducts();
    return { mode: "local", message: "No se pudo conectar Firebase. Se usará localStorage.", error };
  }
}

async function seedFirebaseIfEmpty() {
  const productsSnap = await db.collection("products").limit(1).get();
  if (productsSnap.empty) {
    const batch = db.batch();
    DEFAULT_PRODUCTS.forEach((product) => {
      const clean = cleanProduct(product);
      const ref = db.collection("products").doc(clean.id);
      batch.set(ref, {
        ...clean,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    await batch.commit();
  }

  const settingsRef = db.collection("settings").doc("main");
  const settingsSnap = await settingsRef.get();
  if (!settingsSnap.exists) {
    await settingsRef.set({
      ...DEFAULT_SETTINGS,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }
}

async function getProducts() {
  if (!firebaseMode || !db) return sortProducts(localGetProducts());
  const snap = await db.collection("products").get();
  const products = snap.docs.map(doc => cleanProduct({ id: doc.id, ...doc.data() }));
  return sortProducts(products);
}

function watchProducts(callback, onError) {
  if (!firebaseMode || !db) {
    callback(sortProducts(localGetProducts()));
    return () => {};
  }

  return db.collection("products").onSnapshot(snapshot => {
    const products = snapshot.docs.map(doc => cleanProduct({ id: doc.id, ...doc.data() }));
    callback(sortProducts(products));
  }, error => {
    console.error("Error escuchando productos:", error);
    if (onError) onError(error);
  });
}

async function upsertProduct(product) {
  const clean = cleanProduct(product);
  if (!firebaseMode || !db) {
    const products = localGetProducts();
    const index = products.findIndex(p => p.id === clean.id);
    if (index >= 0) products[index] = clean;
    else products.unshift(clean);
    localSaveProducts(products);
    return clean;
  }

  await db.collection("products").doc(clean.id).set({
    ...clean,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
  return clean;
}

async function deleteProductById(id) {
  if (!firebaseMode || !db) {
    const products = localGetProducts().filter(p => p.id !== id);
    localSaveProducts(products);
    return;
  }
  await db.collection("products").doc(id).delete();
}

async function replaceProducts(newProducts) {
  const cleanList = newProducts.map(cleanProduct);
  if (!firebaseMode || !db) {
    localSaveProducts(cleanList);
    return cleanList;
  }

  const existing = await db.collection("products").get();
  const deleteBatches = [];
  let batch = db.batch();
  let count = 0;

  existing.docs.forEach(doc => {
    batch.delete(doc.ref);
    count += 1;
    if (count === 450) {
      deleteBatches.push(batch.commit());
      batch = db.batch();
      count = 0;
    }
  });
  if (count > 0) deleteBatches.push(batch.commit());
  await Promise.all(deleteBatches);

  const writeBatches = [];
  batch = db.batch();
  count = 0;
  cleanList.forEach(product => {
    batch.set(db.collection("products").doc(product.id), {
      ...product,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    count += 1;
    if (count === 450) {
      writeBatches.push(batch.commit());
      batch = db.batch();
      count = 0;
    }
  });
  if (count > 0) writeBatches.push(batch.commit());
  await Promise.all(writeBatches);
  return cleanList;
}

async function getSettings() {
  if (!firebaseMode || !db) {
    lastSettings = localGetSettings();
    return lastSettings;
  }
  const snap = await db.collection("settings").doc("main").get();
  lastSettings = snap.exists ? { ...DEFAULT_SETTINGS, ...snap.data() } : { ...DEFAULT_SETTINGS };
  return lastSettings;
}

function watchSettings(callback, onError) {
  if (!firebaseMode || !db) {
    const settings = localGetSettings();
    lastSettings = settings;
    callback(settings);
    return () => {};
  }

  return db.collection("settings").doc("main").onSnapshot(doc => {
    const settings = doc.exists ? { ...DEFAULT_SETTINGS, ...doc.data() } : { ...DEFAULT_SETTINGS };
    lastSettings = settings;
    callback(settings);
  }, error => {
    console.error("Error escuchando configuración:", error);
    if (onError) onError(error);
  });
}

async function saveSettings(settings) {
  const clean = {
    storeName: String(settings.storeName || DEFAULT_SETTINGS.storeName).trim(),
    whatsapp: String(settings.whatsapp || DEFAULT_SETTINGS.whatsapp).trim()
  };
  lastSettings = clean;
  if (!firebaseMode || !db) {
    localSaveSettings(clean);
    return clean;
  }
  await db.collection("settings").doc("main").set({
    ...clean,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
  return clean;
}

async function uploadImageFile(file) {
  if (!file) return "";

  if (!firebaseMode || !storage) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  const filePath = `product-images/${Date.now()}-${safeFileName(file.name)}`;
  const ref = storage.ref().child(filePath);
  await ref.put(file);
  return await ref.getDownloadURL();
}

function formatPrice(value) {
  const number = Number(value || 0);
  return `Bs ${number.toLocaleString("es-BO", { maximumFractionDigits: 2 })}`;
}

function productImage(product) {
  return product && product.image && String(product.image).trim() ? String(product.image).trim() : "";
}

function whatsappLink(message, settings = lastSettings) {
  const phone = String((settings || DEFAULT_SETTINGS).whatsapp || DEFAULT_SETTINGS.whatsapp).replace(/[^\d]/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

window.ElectroData = {
  DEFAULT_SETTINGS,
  DEFAULT_PRODUCTS,
  initDataStore,
  getProducts,
  watchProducts,
  upsertProduct,
  deleteProductById,
  replaceProducts,
  getSettings,
  watchSettings,
  saveSettings,
  uploadImageFile,
  formatPrice,
  productImage,
  whatsappLink,
  escapeHtml,
  generateId,
  firebaseConfigIsReady,
  get mode() {
    return lastMode;
  }
};
