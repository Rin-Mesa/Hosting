/* ---------- Data & Persistence ---------- */
// default product set (used when no saved products found)
const defaultProducts = [
    { id: 1, name: "Black T-Shirt", category: "Clothing", price: 18, desc: "Comfort cotton t-shirt", img: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=60" },
    { id: 2, name: "Casual Sneakers", category: "Shoes", price: 45, desc: "Everyday sneakers with comfy sole", img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=60" },
    { id: 3, name: "Wrist Watch", category: "Accessories", price: 79, desc: "Classic analog watch", img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=60" },
    { id: 4, name: "Blue Jeans", category: "Clothing", price: 38, desc: "Slim-fit jeans", img: "https://images.unsplash.com/photo-1514996937319-344454492b37?w=800&q=60" },
    { id: 5, name: "Leather Belt", category: "Accessories", price: 25, desc: "Genuine leather belt", img: "https://images.unsplash.com/photo-1503602642458-232111445657?w=800&q=60" },
    { id: 6, name: "Running Shoes", category: "Shoes", price: 60, desc: "Lightweight running shoes", img: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&q=60" },
    { id: 7, name: "Hooded Sweatshirt", category: "Clothing", price: 30, desc: "Warm and cozy hoodie", img: "https://images.unsplash.com/photo-1520975698511-3f2f4c0a5f2d?w=800&q=60" },
    { id: 8, name: "Sunglasses", category: "Accessories", price: 50, desc: "Stylish UV protection sunglasses", img: "https://images.unsplash.com/photo-1504198453319-5ce911bafcde?w=800&q=60" }
];

// products persistence key
const PRODUCTS_KEY = "static_shop_products_v1";
const CART_KEY = "static_shop_cart_v1";

// load products from localStorage or fall back to defaults
function loadProductsFromStorage() {
    const raw = localStorage.getItem(PRODUCTS_KEY);
    if (!raw) {
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(defaultProducts));
        return structuredClone(defaultProducts);
    }
    try { return JSON.parse(raw) } catch (e) { localStorage.setItem(PRODUCTS_KEY, JSON.stringify(defaultProducts)); return structuredClone(defaultProducts) }
}

let products = loadProductsFromStorage();
let cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]");

/* ---------- UI helpers ---------- */
const el = id => document.getElementById(id);
const overlay = el("overlay");
const modalContent = el("modalContent");
const productGrid = el("productGrid");
const qInput = el("q");
const categoryFilter = el("categoryFilter");
const priceRange = el("priceRange");
const priceVal = el("priceVal");
const resetFilters = el("resetFilters");
const cartCount = el("cartCount");

/* ---------- Render ---------- */
function uniqueCategories() {
    const cats = new Set(products.map(p => p.category));
    return Array.from(cats).sort();
}
function populateCategoryFilter() {
    const cats = uniqueCategories();
    categoryFilter.innerHTML = '<option value="all">All categories</option>' + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
}
function escapeHtml(s) { return String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') }

/* product card */
function renderProducts(list) {
    productGrid.innerHTML = "";
    if (list.length === 0) {
        productGrid.innerHTML = "<div style='grid-column:1/-1;padding:24px;background:#fff;border-radius:12px;text-align:center'>No products found.</div>";
        return;
    }
    list.forEach(p => {
        const node = document.createElement("div");
        node.className = "card";
        node.innerHTML = `
      <img src="${p.img}" alt="${escapeHtml(p.name)}" loading="lazy" />
      <h3>${escapeHtml(p.name)}</h3>
      <div class="meta">${escapeHtml(p.category)}</div>
      <div class="price">$${Number(p.price).toFixed(2)}</div>
      <div class="actions">
        <button class="btn" data-action="view" data-id="${p.id}">View</button>
        <button class="btn" data-action="add" data-id="${p.id}">Add</button>
      </div>
    `;
        productGrid.appendChild(node);
    });
}

/* ---------- Filters & Search ---------- */
function applyFilters() {
    const q = qInput.value.trim().toLowerCase();
    const cat = categoryFilter.value;
    const maxPrice = Number(priceRange.value);
    let filtered = products.filter(p => {
        return (cat === "all" || p.category === cat) &&
            (p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)) &&
            (p.price <= maxPrice);
    });
    renderProducts(filtered);
}

/* ---------- Cart ---------- */
function saveCart() { localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartUI(); }
function updateCartUI() { cartCount.innerText = `Cart: ${cart.reduce((s, i) => s + i.qty, 0)}`; }
function addToCart(id, qty = 1) {
    const p = products.find(x => x.id === id); if (!p) return alert("Product not found");
    const existing = cart.find(i => i.id === id);
    if (existing) existing.qty += qty; else cart.push({ id: p.id, name: p.name, price: p.price, img: p.img, qty });
    saveCart();
    showToast("Added to cart");
}
function changeQty(index, delta) {
    cart[index].qty += delta;
    if (cart[index].qty <= 0) cart.splice(index, 1);
    saveCart();
}
function removeCartItem(index) {
    cart.splice(index, 1); saveCart();
}

/* ---------- Modal / Overlay ---------- */
function openModal(html) {
    modalContent.innerHTML = html;
    overlay.style.display = "flex";
    window.scrollTo(0, 0);
}
function closeModal() { overlay.style.display = "none"; modalContent.innerHTML = ""; }

/* ---------- Product Detail Modal ---------- */
function openProductView(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    openModal(`
    <div style="display:flex;gap:16px;flex-wrap:wrap">
      <div style="flex:1;min-width:260px"><img src="${p.img}" style="width:100%;border-radius:10px;object-fit:cover" /></div>
      <div style="flex:1;min-width:260px">
        <h2>${escapeHtml(p.name)}</h2>
        <div class="muted">${escapeHtml(p.category)}</div>
        <p style="margin-top:12px">${escapeHtml(p.desc)}</p>
        <div style="font-weight:800;font-size:20px;margin-top:12px">$${Number(p.price).toFixed(2)}</div>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="btn" id="addOne">Add to cart</button>
          <button class="btn" id="checkoutNow">Checkout</button>
          <button class="btn" id="closeModal" style="background:#eee;color:#111">Close</button>
        </div>
      </div>
    </div>
  `);

    el("addOne").onclick = () => { addToCart(p.id, 1); }
    el("checkoutNow").onclick = () => { closeModal(); openCart(); el("checkoutBtn")?.scrollIntoView({ behavior: "smooth" }); }
    el("closeModal").onclick = () => closeModal();
}

/* ---------- Cart Modal ---------- */
function openCart() {
    const itemsHtml = cart.length ? cart.map((it, idx) => `
    <div class="cart-item">
      <img src="${it.img}" alt="${escapeHtml(it.name)}" />
      <div style="flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div><strong>${escapeHtml(it.name)}</strong><div class="muted">$${Number(it.price).toFixed(2)}</div></div>
          <div style="text-align:right">
            <div>Qty: <strong>${it.qty}</strong></div>
            <div class="muted">Subtotal: $${(it.price * it.qty).toFixed(2)}</div>
          </div>
        </div>
        <div style="margin-top:8px;display:flex;gap:8px">
          <button class="btn" data-idx="${idx}" data-action="dec">−</button>
          <button class="btn" data-idx="${idx}" data-action="inc">+</button>
          <button class="btn" data-idx="${idx}" data-action="rem" style="background:#eee;color:#111">Remove</button>
        </div>
      </div>
    </div>
  `).join("") : "<div style='padding:18px'>Cart is empty.</div>";

    const total = cart.reduce((s, i) => s + i.price * i.qty, 0).toFixed(2);

    openModal(`
    <div>
      <h2>Your Cart</h2>
      <div class="cart-list">${itemsHtml}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px">
        <div class="muted">Total</div>
        <div style="font-weight:800;font-size:18px">$${total}</div>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn" id="continueShop">Continue</button>
        <button class="btn" id="openCheckout" ${cart.length ? "" : "disabled"}>Checkout</button>
      </div>
    </div>
  `);

    // handlers for item buttons
    modalContent.querySelectorAll('button[data-action]').forEach(btn => {
        const action = btn.dataset.action; const idx = Number(btn.dataset.idx);
        btn.onclick = () => {
            if (action === "inc") changeQty(idx, 1);
            if (action === "dec") changeQty(idx, -1);
            if (action === "rem") removeCartItem(idx);
            openCart(); // refresh
        };
    });

    el("continueShop").onclick = closeModal;
    el("openCheckout").onclick = () => { closeModal(); openCheckout() };
}

/* ---------- Checkout (simulate) ---------- */
function openCheckout() {
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0).toFixed(2);
    openModal(`
    <div>
      <h2>Checkout</h2>
      <div class="row wrap">
        <div style="flex:1;min-width:260px">
          <label>Full name</label><input id="c_name" placeholder="Your name" />
          <label style="margin-top:8px">Email</label><input id="c_email" placeholder="you@example.com" />
          <label style="margin-top:8px">Address</label><textarea id="c_addr" rows="3" placeholder="Shipping address"></textarea>
        </div>
        <div style="width:320px;min-width:260px">
          <div style="background:#fbfdff;padding:12px;border-radius:10px">
            <div class="muted">Order summary</div>
            <div style="margin-top:8px;font-weight:800;font-size:20px">$${total}</div>
            <div class="muted" style="margin-top:8px">${cart.length} item(s)</div>
          </div>
          <div style="margin-top:12px;display:flex;gap:8px">
            <button class="btn" id="checkoutBtn" ${cart.length ? "" : "disabled"}>Place Order</button>
            <button class="btn" id="cancelCheckout" style="background:#eee;color:#111">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  `);

    el("cancelCheckout").onclick = closeModal;
    el("checkoutBtn").onclick = () => {
        const name = el("c_name").value.trim();
        const email = el("c_email").value.trim();
        const addr = el("c_addr").value.trim();
        if (!name || !email || !addr) return alert("Please fill name, email, and address.");
        // simulate placing order: show summary, clear cart
        const order = {
            id: "ORD" + Date.now(),
            name, email, addr,
            items: cart.slice(),
            total: cart.reduce((s, i) => s + i.price * i.qty, 0).toFixed(2),
            date: new Date().toLocaleString()
        };
        // (In real site you'd send `order` to your backend.)
        cart = []; saveCart();
        closeModal();
        openModal(`<div><h2>Order Placed</h2><p>Thank you, ${escapeHtml(name)} — your order <strong>${escapeHtml(order.id)}</strong> has been placed.</p>
    <div class="muted">Total: $${order.total}</div>
    <pre style="background:#f7f9fc;padding:8px;border-radius:8px;margin-top:12px">${escapeHtml(JSON.stringify(order, null, 2))}</pre>
    <div style="margin-top:12px"><button class="btn" id="closeOk">OK</button></div></div>`);
        el("closeOk").onclick = () => closeModal();
    };
}

/* ---------- Admin Panel (frontend only) ---------- */
function openAdmin() {
    const formHtml = `
    <div style="display:grid;gap:8px">
      <h2>Admin — Manage Products</h2>
      <div class="admin-panel">
        <label>Product name<input id="a_name" /></label>
        <label>Category<input id="a_cat" /></label>
        <label>Price<input id="a_price" type="number" min="0" step="0.01" /></label>
        <label>Image URL<input id="a_img" placeholder="https://..." /></label>
        <label>Description<textarea id="a_desc" rows="3"></textarea></label>
        <div style="display:flex;gap:8px">
          <button class="btn" id="a_add">Add product</button>
          <button class="btn" id="a_close" style="background:#eee;color:#111">Close</button>
        </div>
      </div>

      <h3>Existing products</h3>
      <div id="adminList"></div>
    </div>
  `;
    openModal(formHtml);

    el("a_close").onclick = closeModal;
    el("a_add").onclick = () => {
        const name = el("a_name").value.trim(), cat = el("a_cat").value.trim() || "General",
            price = parseFloat(el("a_price").value) || 0, img = el("a_img").value.trim() || 'https://via.placeholder.com/500',
            desc = el("a_desc").value.trim() || "";
        if (!name) return alert("Name required");
        const id = Math.max(0, ...products.map(p => p.id)) + 1;
        const newP = { id, name, category: cat, price, desc, img };
        products.unshift(newP);
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
        populateCategoryFilter(); applyFilters(); renderAdminList();
        // clear inputs
        el("a_name").value = ""; el("a_price").value = ""; el("a_img").value = ""; el("a_desc").value = "";
        showToast("Product added");
    };

    renderAdminList();
}

function renderAdminList() {
    const container = el("adminList");
    container.innerHTML = products.map(p => `
    <div style="display:flex;align-items:center;gap:10px;padding:8px;background:#fff;border-radius:8px;margin-bottom:8px">
      <img src="${p.img}" style="width:64px;height:48px;object-fit:cover;border-radius:6px"/>
      <div style="flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div><strong>${escapeHtml(p.name)}</strong><div class="muted">${escapeHtml(p.category)} • $${Number(p.price).toFixed(2)}</div></div>
          <div style="display:flex;gap:6px">
            <button class="btn edit" data-id="${p.id}">Edit</button>
            <button class="btn" style="background:#eee;color:#111" data-id="${p.id}" data-action="del">Delete</button>
            <button class="btn" style="background:#eee;color:#111" data-id="${p.id}" data-action="view">View</button>
          </div>
        </div>
      </div>
    </div>
  `).join("");
    // attach handlers
    container.querySelectorAll('button[data-action="del"]').forEach(b => {
        b.onclick = () => {
            const id = Number(b.dataset.id);
            if (!confirm("Delete product?")) return;
            products = products.filter(p => p.id !== id);
            localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
            populateCategoryFilter(); applyFilters(); renderAdminList(); showToast("Deleted");
        };
    });
    container.querySelectorAll('button.edit').forEach(b => {
        b.onclick = () => {
            const id = Number(b.dataset.id);
            openEditProduct(id);
        };
    });
    container.querySelectorAll('button[data-action="view"]').forEach(b => {
        b.onclick = () => openProductView(Number(b.dataset.id));
    });
}

function openEditProduct(id) {
    const p = products.find(x => x.id === id); if (!p) return alert("Not found");
    openModal(`
    <div style="display:grid;gap:8px">
      <h2>Edit product</h2>
      <label>Name<input id="e_name" value="${escapeHtml(p.name)}"/></label>
      <label>Category<input id="e_cat" value="${escapeHtml(p.category)}"/></label>
      <label>Price<input id="e_price" type="number" value="${p.price}" /></label>
      <label>Image URL<input id="e_img" value="${escapeHtml(p.img)}" /></label>
      <label>Description<textarea id="e_desc" rows="3">${escapeHtml(p.desc)}</textarea></label>
      <div style="display:flex;gap:8px">
        <button class="btn" id="e_save">Save</button>
        <button class="btn" id="e_cancel" style="background:#eee;color:#111">Cancel</button>
      </div>
    </div>
  `);
    el("e_cancel").onclick = openAdmin;
    el("e_save").onclick = () => {
        p.name = el("e_name").value.trim();
        p.category = el("e_cat").value.trim() || "General";
        p.price = parseFloat(el("e_price").value) || 0;
        p.img = el("e_img").value.trim() || p.img;
        p.desc = el("e_desc").value.trim();
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
        populateCategoryFilter(); applyFilters(); openAdmin();
        showToast("Saved");
    };
}

/* ---------- Tiny Toast ---------- */
function showToast(msg) {
    const t = document.createElement("div");
    t.style.position = "fixed"; t.style.left = "50%"; t.style.transform = "translateX(-50%)"; t.style.bottom = "84px";
    t.style.background = "var(--accent)"; t.style.color = "#fff"; t.style.padding = "8px 12px"; t.style.borderRadius = "8px";
    t.style.zIndex = 9999; t.innerText = msg; document.body.appendChild(t);
    setTimeout(() => { t.style.transition = "opacity 300ms"; t.style.opacity = 0; setTimeout(() => t.remove(), 300) }, 1500);
}

/* ---------- Events ---------- */
document.addEventListener("click", e => {
    const t = e.target;
    // open cart
    if (t.closest && t.closest("#openCart")) { openCart(); }
    // open admin
    if (t.closest && t.closest("#openAdmin")) { openAdmin(); }
    // fab opens product creation quick (same as admin)
    if (t.closest && t.closest("#fab")) { openAdmin(); }
    // product buttons
    if (t.dataset && t.dataset.action) {
        const act = t.dataset.action;
        const id = Number(t.dataset.id);
        if (act === "add") addToCart(id, 1);
        if (act === "view") openProductView(id);
    }
    // overlay click to close (if clicked outside modal)
    if (e.target === overlay) closeModal();
});

// search & filters
qInput.addEventListener("input", () => { applyFilters(); });
categoryFilter.addEventListener("change", applyFilters);
priceRange.addEventListener("input", () => { priceVal.innerText = priceRange.value; applyFilters(); });
resetFilters.addEventListener("click", () => {
    qInput.value = ""; categoryFilter.value = "all"; priceRange.value = 100; priceVal.innerText = 100; applyFilters();
});

/* ---------- Init ---------- */
function init() {
    populateCategoryFilter();
    priceRange.value = 100;
    priceVal.innerText = priceRange.value;
    applyFilters();
    updateCartUI();
    // listen for storage changes from other tabs
    window.addEventListener("storage", e => {
        if (e.key === PRODUCTS_KEY) { products = loadProductsFromStorage(); populateCategoryFilter(); applyFilters(); }
        if (e.key === CART_KEY) { cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); updateCartUI(); }
    });
}

init();