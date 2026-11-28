/* ======================================================================
   MAA KRIPA PHARMA - CLIENT LOGIC & INTERACTIVITY
   Modular, Clean, Handcrafted Vanilla ES6 JavaScript
   Features: Dark Mode, Cart Drawer, Live Search & Chips, Fast Order Placement
   ====================================================================== */

const CART_KEY = "mkp_cart_items_v2";
const THEME_KEY = "mkp_theme_pref";

// -----------------------------
// 1. Theme Controller (Dark/Light)
// -----------------------------
function initTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
    }
    updateThemeIcon();
}

function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    updateThemeIcon();
}

function updateThemeIcon() {
    const isDark = document.body.classList.contains('dark-mode');
    const toggleBtns = document.querySelectorAll('.theme-toggle-btn');
    toggleBtns.forEach(btn => {
        btn.textContent = isDark ? '☀️' : '🌙';
        btn.title = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    });
}

// -----------------------------
// 2. Cart Management Utilities
// -----------------------------
function getCart() {
    try {
        const raw = localStorage.getItem(CART_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
    renderCartDrawer();
}

function updateCartBadge() {
    const cart = getCart();
    const count = cart.reduce((acc, item) => acc + (item.qty || 1), 0);
    const badges = document.querySelectorAll("#cart-count, .cart-badge");
    badges.forEach(b => {
        b.textContent = count;
    });
}

function addToCart(product) {
    const cart = getCart();
    const existing = cart.find(item => item.id === product.id);

    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            pack: product.pack || '',
            qty: 1
        });
    }

    saveCart(cart);
    createToast(`Added "${product.name}" to cart!`, "success");
}

function changeItemQty(id, delta) {
    const cart = getCart();
    const item = cart.find(p => p.id === id);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
        removeFromCart(id);
        return;
    }

    saveCart(cart);
    if (document.body.dataset.page === "cart") {
        renderCartPage();
    }
}

function removeFromCart(id) {
    let cart = getCart();
    cart = cart.filter(item => item.id !== id);
    saveCart(cart);
    createToast("Item removed from cart", "info");

    if (document.body.dataset.page === "cart") {
        renderCartPage();
    }
}

function formatMoney(amount) {
    return Number(amount || 0).toFixed(2);
}

// -----------------------------
// 3. Slide-over Cart Drawer
// -----------------------------
function createCartDrawerElements() {
    if (document.getElementById("global-cart-drawer")) return;

    const drawerHTML = `
        <div id="cart-drawer-backdrop" class="cart-drawer-backdrop" onclick="closeCartDrawer()"></div>
        <div id="global-cart-drawer" class="cart-drawer">
            <div class="drawer-head">
                <h3>🛍️ Your Cart Drawer</h3>
                <button class="drawer-close-btn" onclick="closeCartDrawer()">&times;</button>
            </div>
            <div id="drawer-items" class="drawer-items-list">
                <!-- Populated via script -->
            </div>
            <div class="drawer-footer">
                <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:6px;">
                    <span>Subtotal:</span>
                    <span>₹<span id="drawer-subtotal">0.00</span></span>
                </div>
                <div style="display:flex;justify-content:space-between;color:var(--text-muted);font-size:0.88rem;margin-bottom:14px;">
                    <span>GST (12%):</span>
                    <span>₹<span id="drawer-gst">0.00</span></span>
                </div>
                <div style="display:flex;justify-content:space-between;font-weight:900;font-size:1.15rem;color:var(--text-heading);margin-bottom:18px;">
                    <span>Grand Total:</span>
                    <span>₹<span id="drawer-grandtotal">0.00</span></span>
                </div>
                <div style="display:flex;gap:10px;">
                    <a href="/cart" class="btn-primary btn-block" style="padding:12px;">Checkout Now →</a>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', drawerHTML);
}

function openCartDrawer() {
    createCartDrawerElements();
    document.getElementById("cart-drawer-backdrop").classList.add("active");
    document.getElementById("global-cart-drawer").classList.add("active");
    renderCartDrawer();
}

function closeCartDrawer() {
    const backdrop = document.getElementById("cart-drawer-backdrop");
    const drawer = document.getElementById("global-cart-drawer");
    if (backdrop) backdrop.classList.remove("active");
    if (drawer) drawer.classList.remove("active");
}

function renderCartDrawer() {
    const container = document.getElementById("drawer-items");
    if (!container) return;

    const cart = getCart();
    if (!cart.length) {
        container.innerHTML = `
            <div style="text-align:center;padding:30px 10px;color:var(--text-muted);">
                <p>Your cart is empty.</p>
                <a href="/products" style="color:var(--primary);font-weight:700;display:inline-block;margin-top:8px;">Browse Products</a>
            </div>
        `;
        document.getElementById("drawer-subtotal").textContent = "0.00";
        document.getElementById("drawer-gst").textContent = "0.00";
        document.getElementById("drawer-grandtotal").textContent = "0.00";
        return;
    }

    let subtotal = 0;
    container.innerHTML = cart.map(item => {
        const lineTotal = item.price * item.qty;
        subtotal += lineTotal;

        return `
            <div class="drawer-item-row">
                <div style="flex:1;padding-right:10px;">
                    <b style="font-size:0.92rem;color:var(--text-heading);display:block;">${item.name}</b>
                    <small style="color:var(--text-muted);">₹${formatMoney(item.price)} × ${item.qty}</small>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                    <button onclick="changeItemQty('${item.id}', -1)" style="padding:2px 8px;background:var(--bg-surface);border:1px solid var(--border-light);border-radius:4px;font-weight:bold;">-</button>
                    <span style="font-weight:700;font-size:0.9rem;">${item.qty}</span>
                    <button onclick="changeItemQty('${item.id}', 1)" style="padding:2px 8px;background:var(--bg-surface);border:1px solid var(--border-light);border-radius:4px;font-weight:bold;">+</button>
                    <button onclick="removeFromCart('${item.id}')" style="background:none;border:none;color:#ef4444;cursor:pointer;margin-left:4px;">🗑️</button>
                </div>
            </div>
        `;
    }).join('');

    const gst = subtotal * 0.12;
    const total = subtotal + gst;
    document.getElementById("drawer-subtotal").textContent = formatMoney(subtotal);
    document.getElementById("drawer-gst").textContent = formatMoney(gst);
    document.getElementById("drawer-grandtotal").textContent = formatMoney(total);
}

// -----------------------------
// 4. Products Catalog Page
// -----------------------------
async function initProductsPage() {
    const container = document.getElementById("product-list");
    if (!container) return;

    const searchInput = document.getElementById("search-input");
    const categoryFilter = document.getElementById("category-filter");

    const urlParams = new URLSearchParams(window.location.search);
    const initialCategory = urlParams.get('category');
    if (initialCategory && categoryFilter) {
        categoryFilter.value = initialCategory;
    }

    let allProducts = [];

    try {
        const res = await fetch('/api/products?category=all');
        const data = await res.json();
        if (data.success && data.products) {
            allProducts = data.products;
        }
    } catch (err) {
        console.warn("API load error", err);
    }

    function renderProducts() {
        const query = (searchInput?.value || "").toLowerCase().trim();
        const cat = categoryFilter?.value || "all";

        const filtered = allProducts.filter(p => {
            const matchesCat = (cat === "all") || (p.category === cat);
            const text = ((p.name || "") + " " + (p.description || "") + " " + (p.pack || "")).toLowerCase();
            const matchesQuery = query ? text.includes(query) : true;
            return matchesCat && matchesQuery;
        });

        if (!filtered.length) {
            container.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-muted);">
                    <p style="font-size: 16px;">No medicines found matching your filter.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filtered.map(p => {
            let marginBadge = "";
            if (p.mrp && p.price && p.mrp > p.price) {
                const discount = Math.round(((p.mrp - p.price) / p.mrp) * 100);
                if (discount > 5) {
                    marginBadge = `<span style="background: #dcfce7; color: #15803d; font-size: 0.72rem; font-weight: 800; padding: 2px 8px; border-radius: 9999px;">${discount}% MARGIN</span>`;
                }
            }

            return `
                <article class="product-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                        <span class="product-tag tag-blue">${p.category}</span>
                        ${marginBadge}
                    </div>
                    <div class="product-info">
                        <h3>${p.name}</h3>
                        <p class="product-pack">Pack: <b>${p.pack || '-'}</b></p>
                        <p class="product-desc">${p.description || ''}</p>
                        <div class="product-pricing-box">
                            <span class="product-price">₹${formatMoney(p.price)}</span>
                            ${p.mrp ? `<span class="product-mrp">₹${formatMoney(p.mrp)}</span>` : ''}
                        </div>
                    </div>
                    <button 
                        class="btn-primary add-to-cart"
                        data-id="${p.id}"
                        data-name="${p.name}"
                        data-price="${p.price}"
                        data-pack="${p.pack || ''}">
                        + Add to Cart
                    </button>
                </article>
            `;
        }).join('');

        bindAddToCartButtons();
    }

    searchInput?.addEventListener("input", renderProducts);
    categoryFilter?.addEventListener("change", renderProducts);

    renderProducts();
}

function bindAddToCartButtons() {
    document.querySelectorAll(".add-to-cart").forEach(btn => {
        btn.addEventListener("click", () => {
            const product = {
                id: btn.dataset.id,
                name: btn.dataset.name,
                price: parseFloat(btn.dataset.price),
                pack: btn.dataset.pack || ''
            };
            addToCart(product);
        });
    });
}

// -----------------------------
// 5. Home Page Featured Products
// -----------------------------
async function renderHomeFeatured() {
    const container = document.getElementById("home-featured");
    if (!container) return;

    let featured = [];
    try {
        const res = await fetch('/api/products?category=all');
        const data = await res.json();
        if (data.success && data.products) {
            featured = data.products.slice(0, 8);
        }
    } catch (err) {
        console.warn(err);
    }

    if (!featured.length) return;

    container.innerHTML = featured.map(p => {
        let marginBadge = "";
        if (p.mrp && p.price && p.mrp > p.price) {
            const discount = Math.round(((p.mrp - p.price) / p.mrp) * 100);
            if (discount > 5) {
                marginBadge = `<span style="background: #dcfce7; color: #15803d; font-size: 0.72rem; font-weight: 800; padding: 2px 8px; border-radius: 9999px;">${discount}% MARGIN</span>`;
            }
        }

        return `
            <article class="product-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <span class="product-tag tag-blue">${p.category}</span>
                    ${marginBadge}
                </div>
                <div class="product-info">
                    <h3>${p.name}</h3>
                    <p class="product-pack">Pack: <b>${p.pack || '-'}</b></p>
                    <div class="product-pricing-box">
                        <span class="product-price">₹${formatMoney(p.price)}</span>
                        ${p.mrp ? `<span class="product-mrp">₹${formatMoney(p.mrp)}</span>` : ''}
                    </div>
                </div>
                <button 
                    class="btn-primary add-to-cart"
                    data-id="${p.id}"
                    data-name="${p.name}"
                    data-price="${p.price}"
                    data-pack="${p.pack || ''}">
                    + Add to Cart
                </button>
            </article>
        `;
    }).join('');

    bindAddToCartButtons();
}

// -----------------------------
// 6. Cart Page Rendering
// -----------------------------
function renderCartPage() {
    const tbody = document.getElementById("cart-items");
    const emptyBox = document.getElementById("cart-empty");
    const wrapper = document.getElementById("cart-wrapper");

    if (!tbody || !emptyBox || !wrapper) return;

    const cart = getCart();

    if (!cart.length) {
        emptyBox.classList.remove("hidden");
        wrapper.classList.add("hidden");
        return;
    }

    emptyBox.classList.add("hidden");
    wrapper.classList.remove("hidden");

    let subtotal = 0;

    tbody.innerHTML = cart.map(item => {
        const lineTotal = item.price * item.qty;
        subtotal += lineTotal;

        return `
            <tr>
                <td>
                    <b>${item.name}</b><br>
                    <small style="color:var(--text-muted);">${item.pack ? 'Pack: ' + item.pack : ''}</small>
                </td>
                <td>₹${formatMoney(item.price)}</td>
                <td>
                    <div style="display:inline-flex;align-items:center;gap:6px;">
                        <button onclick="changeItemQty('${item.id}', -1)" style="padding:4px 10px;background:var(--bg-surface-subtle);border:1px solid var(--border-light);border-radius:4px;font-weight:bold;">-</button>
                        <span style="font-weight:700;min-width:20px;text-align:center;">${item.qty}</span>
                        <button onclick="changeItemQty('${item.id}', 1)" style="padding:4px 10px;background:var(--bg-surface-subtle);border:1px solid var(--border-light);border-radius:4px;font-weight:bold;">+</button>
                    </div>
                </td>
                <td><b>₹${formatMoney(lineTotal)}</b></td>
                <td>
                    <button onclick="removeFromCart('${item.id}')" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:16px;">🗑️</button>
                </td>
            </tr>
        `;
    }).join('');

    const gst = subtotal * 0.12;
    const total = subtotal + gst;

    document.getElementById("summary-subtotal").textContent = formatMoney(subtotal);
    document.getElementById("summary-gst").textContent = formatMoney(gst);
    document.getElementById("summary-total").textContent = formatMoney(total);
}

// -----------------------------
// 7. Toast Alerts
// -----------------------------
function createToast(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        container.style.cssText = "position:fixed;bottom:24px;right:24px;display:flex;flex-direction:column;gap:10px;z-index:999999;";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.textContent = message;
    toast.style.cssText = `
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#0284c7'};
        color: #ffffff;
        padding: 12px 20px;
        border-radius: 8px;
        font-weight: 700;
        font-size: 0.9rem;
        box-shadow: 0 8px 24px rgba(0,0,0,0.2);
        animation: toastIn 0.3s ease;
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 2800);
}

// -----------------------------
// 8. Auth State in Navigation
// -----------------------------
async function updateNavAuthState() {
    try {
        const res = await fetch('/api/auth/current-user');
        const data = await res.json();
        const authLink = document.getElementById('nav-auth-link');
        if (authLink) {
            if (data.authenticated && data.user) {
                authLink.textContent = `👤 ${data.user.shop_name || 'My Account'}`;
                authLink.href = "/account";
            } else {
                authLink.textContent = "Login / Register";
                authLink.href = "/login";
            }
        }
    } catch (err) {}
}

// -----------------------------
// DOM Ready Lifecycle
// -----------------------------
document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    updateCartBadge();
    updateNavAuthState();

    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    const page = document.body.dataset.page;
    if (page === "home") renderHomeFeatured();
    if (page === "products") initProductsPage();
    if (page === "cart") renderCartPage();
});
