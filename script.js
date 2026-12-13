// =========================================================================
// 1. CONFIGURATION PLACEHOLDERS (REPLACE THESE 3 VALUES BEFORE DEPLOYING)
// =========================================================================
const SUPABASE_URL = "https://bwpmmrmbdccdrkdthrdp.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_haRAq_ZoOON4rAEjAdCFHA_9fnPMGh3";
const RAZORPAY_KEY_ID = "YOUR_RAZORPAY_KEY_ID";

// Initialize Supabase Client
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Global App State
let siteSettings = {};
let products = [];
let cart = JSON.parse(localStorage.getItem("royal_stone_cart") || "[]");
let currentUser = null;

// =========================================================================
// 2. INITIALIZATION & LIVE DATA LOADING
// =========================================================================
document.addEventListener("DOMContentLoaded", async () => {
  await checkAuthSession();
  await loadSiteSettings();
  await loadProducts();
  updateCartUI();
});

async function checkAuthSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  currentUser = session?.user || null;
  updateAdminUIState();

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    updateAdminUIState();
  });
}

function updateAdminUIState() {
  const adminBarBtn = document.getElementById("open-admin-bar-btn");
  const footerLink = document.querySelector(".owner-login-link");
  if (currentUser) {
    adminBarBtn.classList.remove("hidden");
    footerLink.textContent = "Owner Admin Dashboard";
    loadOrders();
  } else {
    adminBarBtn.classList.add("hidden");
    footerLink.textContent = "Owner Login";
  }
}

// =========================================================================
// 3. LOAD & APPLY LIVE THEME, BACKGROUNDS, AND TEXT
// =========================================================================
async function loadSiteSettings() {
  const { data, error } = await supabaseClient
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .single();

  if (error || !data) {
    console.error("Failed to load site settings:", error);
    return;
  }

  siteSettings = data;
  applyThemeAndContent(data);
  populateAdminSettingsForm(data);
}

function applyThemeAndContent(s) {
  // CSS Variables
  const root = document.documentElement;
  root.style.setProperty("--bg-color", s.bg_color || "#faf8f5");
  root.style.setProperty("--bg-gradient-end", s.bg_gradient_end || "#efe9e0");
  root.style.setProperty("--primary-color", s.primary_color || "#8b5a2b");
  root.style.setProperty("--card-color", s.card_color || "#ffffff");
  root.style.setProperty("--text-color", s.text_color || "#2c241e");
  root.style.setProperty("--heading-font", s.font_family || "'Playfair Display', serif");
  root.style.setProperty("--body-font", s.body_font || "'Plus Jakarta Sans', sans-serif");

  // Full-Page Background (Image vs Gradient vs Solid)
  const body = document.body;
  const siteOverlay = document.getElementById("site-bg-overlay");
  const opacity = Number(s.bg_overlay_opacity ?? 0.45);

  if (s.site_bg_image) {
    body.style.backgroundImage = `url('${s.site_bg_image}')`;
    siteOverlay.style.background = `rgba(0, 0, 0, ${opacity})`;
  } else if (s.bg_type === "gradient") {
    body.style.backgroundImage = `linear-gradient(135deg, ${s.bg_color}, ${s.bg_gradient_end})`;
    siteOverlay.style.background = "transparent";
  } else {
    body.style.backgroundImage = "none";
    body.style.backgroundColor = s.bg_color;
    siteOverlay.style.background = "transparent";
  }

  // Hero Banner Background Image
  const heroSection = document.getElementById("hero-section");
  const heroOverlay = document.getElementById("hero-overlay");
  if (s.hero_bg_image) {
    heroSection.style.backgroundImage = `url('${s.hero_bg_image}')`;
    heroSection.classList.add("has-bg-image");
    heroOverlay.style.background = `rgba(0, 0, 0, ${opacity})`;
  } else {
    heroSection.style.backgroundImage = "none";
    heroSection.classList.remove("has-bg-image");
    heroOverlay.style.background = "transparent";
  }

  // Logo & Text Content
  document.getElementById("page-title").textContent = `${s.store_name} | Hand Made Craft of Stone`;
  document.getElementById("nav-store-name").textContent = s.store_name;

  const logoImg = document.getElementById("nav-logo");
  if (s.logo_url) {
    logoImg.src = s.logo_url;
    logoImg.classList.remove("hidden");
  } else {
    logoImg.classList.add("hidden");
  }

  const annBar = document.getElementById("announcement-bar");
  annBar.textContent = s.announcement_text || "";
  annBar.style.display = s.announcement_text ? "block" : "none";

  document.getElementById("hero-headline").textContent = s.hero_headline;
  document.getElementById("hero-subheadline").textContent = s.hero_subheadline;
  document.getElementById("about-title").textContent = s.about_title;
  document.getElementById("about-text").textContent = s.about_text;
  document.getElementById("display-phone").textContent = s.contact_phone;
  document.getElementById("display-whatsapp").textContent = s.contact_whatsapp;
  document.getElementById("display-email").textContent = s.contact_email;
  document.getElementById("footer-text").textContent = s.footer_text;
}

// =========================================================================
// 4. PRODUCTS CATALOG RENDERING
// =========================================================================
async function loadProducts() {
  const { data, error } = await supabaseClient
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error loading products:", error);
    return;
  }

  products = data || [];
  renderStorefrontProducts();
  renderAdminProductsList();
}

function renderStorefrontProducts() {
  const grid = document.getElementById("products-grid");
  if (products.length === 0) {
    grid.innerHTML = `<p style="text-align:center;grid-column:1/-1;">New handcrafted stone pieces arriving soon.</p>`;
    return;
  }

  grid.innerHTML = products.map((p) => `
    <article class="product-card">
      <div class="product-img-wrap">
        <img src="${p.image_url || 'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=800&q=80'}" alt="${escapeHtml(p.name)}" loading="lazy" />
        <span class="stock-badge ${p.in_stock ? 'in' : 'out'}">
          ${p.in_stock ? 'In Stock' : 'Out of Stock'}
        </span>
      </div>
      <div class="product-body">
        <h3 class="product-title">${escapeHtml(p.name)}</h3>
        <p class="product-desc">${escapeHtml(p.description || '')}</p>
        <div class="product-footer">
          <span class="product-price">₹${Number(p.price).toLocaleString('en-IN')}</span>
          <button 
            class="btn-primary" 
            ${!p.in_stock ? 'disabled' : ''} 
            onclick="addToCart('${p.id}')">
            ${p.in_stock ? 'Add to Cart' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  `).join("");
}

// =========================================================================
// 5. SHOPPING CART LOGIC
// =========================================================================
function addToCart(productId) {
  const prod = products.find((p) => p.id === productId);
  if (!prod || !prod.in_stock) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: prod.id,
      name: prod.name,
      price: Number(prod.price),
      image_url: prod.image_url,
      qty: 1
    });
  }

  saveCart();
  showToast(`Added "${prod.name}" to cart`);
}

function updateCartQty(productId, delta) {
  const idx = cart.findIndex((item) => item.id === productId);
  if (idx === -1) return;

  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) {
    cart.splice(idx, 1);
  }
  saveCart();
}

function saveCart() {
  localStorage.setItem("royal_stone_cart", JSON.stringify(cart));
  updateCartUI();
}

function updateCartUI() {
  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  document.getElementById("cart-count").textContent = totalCount;
  document.getElementById("cart-total").textContent = totalAmount.toLocaleString("en-IN");
  document.getElementById("checkout-total-btn").textContent = totalAmount.toLocaleString("en-IN");

  const container = document.getElementById("cart-items-container");
  const proceedBtn = document.getElementById("proceed-checkout-btn");

  if (cart.length === 0) {
    container.innerHTML = `<p style="text-align:center;color:#6b7280;margin-top:40px;">Your cart is currently empty.</p>`;
    proceedBtn.disabled = true;
    hideCheckoutForm();
    return;
  }

  proceedBtn.disabled = false;
  container.innerHTML = cart.map((item) => `
    <div class="cart-item">
      <img src="${item.image_url || 'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=200&q=80'}" alt="${escapeHtml(item.name)}" />
      <div class="cart-item-info">
        <strong>${escapeHtml(item.name)}</strong>
        <div>₹${item.price.toLocaleString("en-IN")} × ${item.qty}</div>
        <div class="qty-controls">
          <button onclick="updateCartQty('${item.id}', -1)">-</button>
          <span>${item.qty}</span>
          <button onclick="updateCartQty('${item.id}', 1)">+</button>
        </div>
      </div>
    </div>
  `).join("");
}

function toggleCart(open) {
  const drawer = document.getElementById("cart-drawer");
  if (open) drawer.classList.remove("hidden");
  else drawer.classList.add("hidden");
}

function showCheckoutForm() {
  document.getElementById("cart-items-container").classList.add("hidden");
  document.getElementById("cart-footer").classList.add("hidden");
  document.getElementById("checkout-form").classList.remove("hidden");
}

function hideCheckoutForm() {
  document.getElementById("cart-items-container").classList.remove("hidden");
  document.getElementById("cart-footer").classList.remove("hidden");
  document.getElementById("checkout-form").classList.add("hidden");
}

// =========================================================================
// 6. RAZORPAY CHECKOUT & SUPABASE ORDER RECORDING
// =========================================================================
function initiateRazorpayPayment(e) {
  e.preventDefault();
  if (cart.length === 0) return;

  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const customerDetails = {
    customer_name: document.getElementById("cust-name").value.trim(),
    customer_phone: document.getElementById("cust-phone").value.trim(),
    customer_email: document.getElementById("cust-email").value.trim(),
    shipping_address: document.getElementById("cust-address").value.trim(),
    pincode: document.getElementById("cust-pincode").value.trim()
  };

  const options = {
    key: RAZORPAY_KEY_ID,
    amount: Math.round(totalAmount * 100), // Amount in paise
    currency: "INR",
    name: siteSettings.store_name || "Royal Handicraft Store",
    description: "Handcrafted Stone Order",
    image: siteSettings.logo_url || "",
    prefill: {
      name: customerDetails.customer_name,
      email: customerDetails.customer_email,
      contact: customerDetails.customer_phone
    },
    theme: {
      color: siteSettings.primary_color || "#8b5a2b"
    },
    handler: async function (response) {
      await recordCompletedOrder(customerDetails, totalAmount, response.razorpay_payment_id);
    }
  };

  const rzp = new window.Razorpay(options);
  rzp.on("payment.failed", function (response) {
    alert("Payment failed: " + response.error.description);
  });
  rzp.open();
}

async function recordCompletedOrder(customerDetails, totalAmount, paymentId) {
  const { error } = await supabaseClient.from("orders").insert([{
    ...customerDetails,
    items: cart,
    total_amount: totalAmount,
    razorpay_payment_id: paymentId,
    status: "Paid"
  }]);

  if (error) {
    console.error("Order save error:", error);
    alert(`Payment succeeded (ID: ${paymentId}), please contact store with this ID.`);
    return;
  }

  cart = [];
  saveCart();
  document.getElementById("checkout-form").reset();
  hideCheckoutForm();
  toggleCart(false);
  showToast(`Order Confirmed! Payment ID: ${paymentId}`);
}

// =========================================================================
// 7. OWNER AUTHENTICATION & ADMIN DASHBOARD CONTROLS
// =========================================================================
function handleOwnerFooterClick() {
  if (currentUser) openAdminModal();
  else document.getElementById("login-modal").classList.remove("hidden");
}

function closeLoginModal() {
  document.getElementById("login-modal").classList.add("hidden");
  document.getElementById("login-error").classList.add("hidden");
}

async function handleOwnerLogin(e) {
  e.preventDefault();
  const
