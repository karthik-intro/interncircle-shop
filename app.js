// Project 05: DevGear Mini E-Commerce App
// Data-driven product catalog, id-keyed cart persisted in localStorage, INR formatting, native <dialog> demo checkout

const STORAGE_KEY = "cart";
const FREE_DELIVERY_THRESHOLD = 500;
const DELIVERY_FEE = 40;

// 10 made-up products with numeric prices (formatted only when displaying)
const products = [
  { id: 1, name: "Dot-Grid Dev Notebook", price: 180, category: "Stationery", imageText: "Dot-Grid Pad" },
  { id: 2, name: "Gel Ink Fineliner Pack", price: 120, category: "Stationery", imageText: "5-Pen Set" },
  { id: 3, name: "Minimal LED Desk Lamp", price: 690, category: "Desk", imageText: "Warm LED" },
  { id: 4, name: "Aluminum Laptop Stand", price: 850, category: "Desk", imageText: "Ergo Stand" },
  { id: 5, name: "Extended Desk Mat", price: 420, category: "Desk", imageText: "90x40cm Mat" },
  { id: 6, name: "Braided USB-C Cable", price: 240, category: "Accessories", imageText: "100W Fast" },
  { id: 7, name: "Mechanical Keycap Puller", price: 150, category: "Accessories", imageText: "Steel Tool" },
  { id: 8, name: "Magnetic Cable Clips", price: 190, category: "Accessories", imageText: "6-Pack Clips" },
  { id: 9, name: "Insulated Coding Mug", price: 360, category: "Desk", imageText: "350ml Steel" },
  { id: 10, name: "Sticky Algorithm Notes", price: 95, category: "Stationery", imageText: "Neon Tabs" },
];

let cart = loadCart();
let activeCategory = "all";

// DOM references
const productGrid = document.getElementById("product-grid");
const categoryBar = document.querySelector(".category-bar");
const cartBody = document.getElementById("cart-body");
const cartTableWrap = document.getElementById("cart-table-wrap");
const emptyCartEl = document.getElementById("empty-cart");
const cartCountEl = document.getElementById("cart-count");
const headerCartPill = document.getElementById("header-cart-pill");
const deliveryBanner = document.getElementById("delivery-banner");
const subtotalEl = document.getElementById("subtotal");
const deliveryEl = document.getElementById("delivery");
const totalEl = document.getElementById("total");
const checkoutBtn = document.getElementById("checkout-btn");
const clearCartBtn = document.getElementById("clear-cart-btn");
const shopBuddy = document.getElementById("shop-buddy");
const buddyNote = document.getElementById("buddy-note");
const confettiLayer = document.getElementById("confetti-layer");

const checkoutDialog = document.getElementById("checkout-dialog");
const dialogItems = document.getElementById("dialog-items");
const dialogTotals = document.getElementById("dialog-totals");
const confirmDemoBtn = document.getElementById("confirm-demo-btn");
const closeDialogBtn = document.getElementById("close-dialog-btn");

function formatINR(amount) {
  return amount.toLocaleString("en-IN", { style: "currency", currency: "INR" });
}

function setBuddy(mood, text) {
  shopBuddy.className = `shop-buddy mood-${mood}`;
  buddyNote.textContent = text;
}

function launchConfetti(originEl) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = originEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const colors = ["#10b981", "#34d399", "#f59e0b", "#38bdf8", "#0f172a"];

  for (let i = 0; i < 22; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti-piece";
    const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.3;
    const dist = 50 + Math.random() * 80;
    piece.style.left = `${cx}px`;
    piece.style.top = `${cy}px`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.setProperty("--tx", `${(Math.cos(angle) * dist).toFixed(1)}px`);
    piece.style.setProperty("--ty", `${(Math.sin(angle) * dist - 20).toFixed(1)}px`);
    piece.style.setProperty("--rot", `${(Math.random() * 480 - 240).toFixed(0)}deg`);
    confettiLayer.append(piece);
    setTimeout(() => piece.remove(), 920);
  }
}

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const clean = {};
    Object.keys(parsed).forEach((key) => {
      const id = Number(key);
      const qty = Math.floor(Number(parsed[key]));
      const exists = products.some((p) => p.id === id);
      if (exists && qty > 0) clean[id] = qty;
    });
    return clean;
  } catch (e) {
    return {};
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (e) {
    // Safe fallback if storage is disabled
  }
  renderCart();
}

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  save();
  const product = products.find((p) => p.id === id);
  const t = totals();
  if (t.subtotal >= FREE_DELIVERY_THRESHOLD) {
    setBuddy("happy", `Added ${product.name}! Free delivery unlocked!`);
  } else {
    setBuddy("idle", `Added ${product.name} to your cart!`);
  }
}

function changeQuantity(id, delta) {
  cart[id] = (cart[id] || 0) + delta;
  if (cart[id] <= 0) delete cart[id];
  save();
}

function removeItem(id) {
  delete cart[id];
  save();
  if (Object.keys(cart).length === 0) {
    setBuddy("idle", "Cart cleared — pick something cool!");
  }
}

function totals() {
  const subtotal = Object.keys(cart).reduce((sum, id) => {
    const p = products.find((x) => x.id === Number(id));
    return p ? sum + p.price * cart[id] : sum;
  }, 0);
  const itemCount = Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  const delivery = subtotal > 0 && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
  return { subtotal, delivery, total: subtotal + delivery, itemCount };
}

function renderCatalogue() {
  productGrid.textContent = "";
  const list =
    activeCategory === "all"
      ? products
      : products.filter((p) => p.category === activeCategory);

  const frag = document.createDocumentFragment();
  list.forEach((p) => {
    const card = document.createElement("article");
    card.className = "product-card";

    const visual = document.createElement("div");
    visual.className = "product-visual";
    const visLabel = document.createElement("span");
    visLabel.className = "visual-label";
    visLabel.textContent = p.imageText;
    visual.append(visLabel);

    const body = document.createElement("div");
    body.className = "product-body";

    const cat = document.createElement("span");
    cat.className = "product-cat";
    cat.textContent = p.category;

    const name = document.createElement("h3");
    name.className = "product-name";
    name.textContent = p.name;

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = formatINR(p.price);

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-primary btn-add";
    addBtn.dataset.addId = String(p.id);
    addBtn.textContent = "Add to Cart";

    body.append(cat, name, price, addBtn);
    card.append(visual, body);
    frag.append(card);
  });

  productGrid.append(frag);
}

function renderCart() {
  cartBody.textContent = "";
  const ids = Object.keys(cart);
  const t = totals();

  cartCountEl.textContent = t.itemCount === 1 ? "1 item" : `${t.itemCount} items`;
  headerCartPill.textContent = `Cart (${t.itemCount})`;

  if (ids.length === 0) {
    cartTableWrap.hidden = true;
    emptyCartEl.hidden = false;
    checkoutBtn.disabled = true;
    clearCartBtn.disabled = true;
    deliveryBanner.textContent = `Add ${formatINR(FREE_DELIVERY_THRESHOLD)} to unlock FREE delivery!`;
  } else {
    cartTableWrap.hidden = false;
    emptyCartEl.hidden = true;
    checkoutBtn.disabled = false;
    clearCartBtn.disabled = false;

    if (t.subtotal >= FREE_DELIVERY_THRESHOLD) {
      deliveryBanner.textContent = "Awesome! You unlocked FREE delivery (₹0).";
    } else {
      const gap = FREE_DELIVERY_THRESHOLD - t.subtotal;
      deliveryBanner.textContent = `Add ${formatINR(gap)} more for FREE delivery (₹40 fee below ₹500).`;
    }

    const frag = document.createDocumentFragment();
    ids.forEach((idStr) => {
      const id = Number(idStr);
      const p = products.find((x) => x.id === id);
      if (!p) return;
      const qty = cart[id];

      const tr = document.createElement("tr");

      const tdName = document.createElement("td");
      tdName.textContent = p.name;

      const tdQty = document.createElement("td");
      const controls = document.createElement("div");
      controls.className = "qty-controls";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "qty-btn";
      decBtn.dataset.action = "dec";
      decBtn.dataset.id = String(id);
      decBtn.setAttribute("aria-label", `Decrease quantity of ${p.name}`);
      decBtn.textContent = "−";

      const qtySpan = document.createElement("span");
      qtySpan.textContent = String(qty);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "qty-btn";
      incBtn.dataset.action = "inc";
      incBtn.dataset.id = String(id);
      incBtn.setAttribute("aria-label", `Increase quantity of ${p.name}`);
      incBtn.textContent = "+";

      controls.append(decBtn, qtySpan, incBtn);
      tdQty.append(controls);

      const tdLine = document.createElement("td");
      tdLine.textContent = formatINR(p.price * qty);

      const tdDel = document.createElement("td");
      const remBtn = document.createElement("button");
      remBtn.type = "button";
      remBtn.className = "remove-btn";
      remBtn.dataset.action = "remove";
      remBtn.dataset.id = String(id);
      remBtn.textContent = "✕";
      remBtn.setAttribute("aria-label", `Remove ${p.name}`);
      tdDel.append(remBtn);

      tr.append(tdName, tdQty, tdLine, tdDel);
      frag.append(tr);
    });
    cartBody.append(frag);
  }

  subtotalEl.textContent = formatINR(t.subtotal);
  deliveryEl.textContent = t.delivery === 0 && t.subtotal > 0 ? "FREE" : formatINR(t.delivery);
  totalEl.textContent = formatINR(t.total);
}

// Event delegation for Add to Cart
productGrid.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-add-id]");
  if (!btn) return;
  addToCart(Number(btn.dataset.addId));
});

// Event delegation for Cart Table buttons
cartBody.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const action = btn.dataset.action;
  if (action === "inc") changeQuantity(id, 1);
  if (action === "dec") changeQuantity(id, -1);
  if (action === "remove") removeItem(id);
});

// Category filtering
categoryBar.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-category]");
  if (!btn) return;
  activeCategory = btn.dataset.category;
  categoryBar.querySelectorAll(".cat-btn").forEach((el) => {
    const active = el === btn;
    el.classList.toggle("is-active", active);
    el.setAttribute("aria-pressed", String(active));
  });
  renderCatalogue();
});

clearCartBtn.addEventListener("click", () => {
  cart = {};
  save();
  setBuddy("idle", "Cart emptied cleanly.");
});

// Open native <dialog> checkout preview
checkoutBtn.addEventListener("click", () => {
  const t = totals();
  dialogItems.textContent = "";
  Object.keys(cart).forEach((idStr) => {
    const p = products.find((x) => x.id === Number(idStr));
    if (!p) return;
    const li = document.createElement("li");
    const left = document.createElement("span");
    left.textContent = `${p.name} × ${cart[idStr]}`;
    const right = document.createElement("strong");
    right.textContent = formatINR(p.price * cart[idStr]);
    li.append(left, right);
    dialogItems.append(li);
  });

  dialogTotals.textContent = `Subtotal: ${formatINR(t.subtotal)} · Delivery: ${
    t.delivery === 0 ? "FREE" : formatINR(t.delivery)
  } · Grand Total: ${formatINR(t.total)}`;

  checkoutDialog.showModal();
});

confirmDemoBtn.addEventListener("click", () => {
  checkoutDialog.close();
  cart = {};
  save();
  launchConfetti(shopBuddy);
  setBuddy("happy", "Congratulations! Demo order preview completed!");
});

closeDialogBtn.addEventListener("click", () => checkoutDialog.close());
checkoutDialog.addEventListener("click", (e) => {
  if (e.target === checkoutDialog) checkoutDialog.close();
});

// Initial render
renderCatalogue();
renderCart();
