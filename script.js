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
  const email = document.getElementById("owner-email").value.trim();
  const password = document.getElementById("owner-password").value;
  const errEl = document.getElementById("login-error");
  const btn = document.getElementById("login-submit-btn");

  btn.disabled = true;
  btn.textContent = "Signing in...";
  errEl.classList.add("hidden");

  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });

  btn.disabled = false;
  btn.textContent = "Sign In to Dashboard";

  if (error) {
    errEl.textContent = error.message;
    errEl.classList.remove("hidden");
    return;
  }

  closeLoginModal();
  openAdminModal();
  showToast("Welcome back, Store Owner!");
}

async function handleOwnerLogout() {
  await supabaseClient.auth.signOut();
  closeAdminModal();
  showToast("Logged out successfully");
}

function openAdminModal() {
  document.getElementById("admin-modal").classList.remove("hidden");
  loadOrders();
}

function closeAdminModal() {
  document.getElementById("admin-modal").classList.add("hidden");
}

function switchAdminTab(tabId, btnEl) {
  document.querySelectorAll(".admin-tab-content").forEach((el) => el.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach((el) => el.classList.remove("active"));
  document.getElementById(tabId).classList.add("active");
  btnEl.classList.add("active");
}

// =========================================================================
// 8. GALLERY IMAGE UPLOAD TO SUPABASE STORAGE (site-assets)
// =========================================================================
async function uploadGalleryImage(file, folder = "general") {
  if (!file) return null;

  const fileExt = file.name.split(".").pop();
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

  const { error: uploadError } = await supabaseClient.storage
    .from("site-assets")
    .upload(fileName, file, { cacheControl: "3600", upsert: false });

  if (uploadError) {
    throw new Error("Image upload failed: " + uploadError.message);
  }

  const { data } = supabaseClient.storage.from("site-assets").getPublicUrl(fileName);
  return data.publicUrl;
}

// =========================================================================
// 9. ADMIN: SAVE THEME, BACKGROUNDS, LOGO & WEBSITE TEXT
// =========================================================================
function populateAdminSettingsForm(s) {
  document.getElementById("set-bg-type").value = s.bg_type || "solid";
  document.getElementById("set-bg-color").value = s.bg_color || "#faf8f5";
  document.getElementById("set-bg-gradient-end").value = s.bg_gradient_end || "#efe9e0";
  document.getElementById("set-primary-color").value = s.primary_color || "#8b5a2b";
  document.getElementById("set-card-color").value = s.card_color || "#ffffff";
  document.getElementById("set-text-color").value = s.text_color || "#2c241e";
  document.getElementById("set-font-family").value = s.font_family || "'Playfair Display', serif";
  document.getElementById("set-body-font").value = s.body_font || "'Plus Jakarta Sans', sans-serif";

  document.getElementById("set-site-bg-url").value = s.site_bg_image || "";
  document.getElementById("site-bg-status").textContent = s.site_bg_image ? "Custom photo active" : "No image set";

  document.getElementById("set-hero-bg-url").value = s.hero_bg_image || "";
  document.getElementById("hero-bg-status").textContent = s.hero_bg_image ? "Custom banner active" : "No image set";

  const op = s.bg_overlay_opacity ?? 0.45;
  document.getElementById("set-overlay-opacity").value = op;
  document.getElementById("overlay-val-display").textContent = Math.round(op * 100) + "%";

  document.getElementById("set-store-name").value = s.store_name || "";
  document.getElementById("set-logo-url").value = s.logo_url || "";
  document.getElementById("logo-status").textContent = s.logo_url ? "Custom logo active" : "No logo uploaded";

  document.getElementById("set-announcement").value = s.announcement_text || "";
  document.getElementById("set-hero-headline").value = s.hero_headline || "";
  document.getElementById("set-hero-subheadline").value = s.hero_subheadline || "";
  document.getElementById("set-about-title").value = s.about_title || "";
  document.getElementById("set-about-text").value = s.about_text || "";
  document.getElementById("set-phone").value = s.contact_phone || "";
  document.getElementById("set-whatsapp").value = s.contact_whatsapp || "";
  document.getElementById("set-email").value = s.contact_email || "";
  document.getElementById("set-footer-text").value = s.footer_text || "";

  toggleGradientPicker();
}

function toggleGradientPicker() {
  const isGrad = document.getElementById("set-bg-type").value === "gradient";
  document.getElementById("gradient-end-group").style.display = isGrad ? "block" : "none";
}

function clearBgImage(target) {
  if (target === "site") {
    document.getElementById("set-site-bg-url").value = "";
    document.getElementById("set-site-bg-file").value = "";
    document.getElementById("site-bg-status").textContent = "Removed (Click Save to apply)";
  } else if (target === "hero") {
    document.getElementById("set-hero-bg-url").value = "";
    document.getElementById("set-hero-bg-file").value = "";
    document.getElementById("hero-bg-status").textContent = "Removed (Click Save to apply)";
  } else if (target === "logo") {
    document.getElementById("set-logo-url").value = "";
    document.getElementById("set-logo-file").value = "";
    document.getElementById("logo-status").textContent = "Removed (Click Save to apply)";
  }
}

async function saveSiteSettings(e) {
  e.preventDefault();
  const btns = document.querySelectorAll(".save-settings-btn");
  btns.forEach((b) => { b.disabled = true; b.textContent = "Uploading & Saving..."; });

  try {
    let siteBgUrl = document.getElementById("set-site-bg-url").value;
    let heroBgUrl = document.getElementById("set-hero-bg-url").value;
    let logoUrl = document.getElementById("set-logo-url").value;

    const siteBgFile = document.getElementById("set-site-bg-file").files[0];
    const heroBgFile = document.getElementById("set-hero-bg-file").files[0];
    const logoFile = document.getElementById("set-logo-file").files[0];

    if (siteBgFile) siteBgUrl = await uploadGalleryImage(siteBgFile, "backgrounds");
    if (heroBgFile) heroBgUrl = await uploadGalleryImage(heroBgFile, "backgrounds");
    if (logoFile) logoUrl = await uploadGalleryImage(logoFile, "logos");

    const updates = {
      bg_type: document.getElementById("set-bg-type").value,
      bg_color: document.getElementById("set-bg-color").value,
      bg_gradient_end: document.getElementById("set-bg-gradient-end").value,
      primary_color: document.getElementById("set-primary-color").value,
      card_color: document.getElementById("set-card-color").value,
      text_color: document.getElementById("set-text-color").value,
      font_family: document.getElementById("set-font-family").value,
      body_font: document.getElementById("set-body-font").value,
      site_bg_image: siteBgUrl,
      hero_bg_image: heroBgUrl,
      bg_overlay_opacity: parseFloat(document.getElementById("set-overlay-opacity").value),
      store_name: document.getElementById("set-store-name").value.trim(),
      logo_url: logoUrl,
      announcement_text: document.getElementById("set-announcement").value.trim(),
      hero_headline: document.getElementById("set-hero-headline").value.trim(),
      hero_subheadline: document.getElementById("set-hero-subheadline").value.trim(),
      about_title: document.getElementById("set-about-title").value.trim(),
      about_text: document.getElementById("set-about-text").value.trim(),
      contact_phone: document.getElementById("set-phone").value.trim(),
      contact_whatsapp: document.getElementById("set-whatsapp").value.trim(),
      contact_email: document.getElementById("set-email").value.trim(),
      footer_text: document.getElementById("set-footer-text").value.trim()
    };

    const { error } = await supabaseClient
      .from("site_settings")
      .update(updates)
      .eq("id", 1);

    if (error) throw error;

    document.getElementById("set-site-bg-file").value = "";
    document.getElementById("set-hero-bg-file").value = "";
    document.getElementById("set-logo-file").value = "";

    await loadSiteSettings();
    showToast("Live website updated successfully!");
  } catch (err) {
    alert(err.message);
  } finally {
    btns.forEach((b) => { b.disabled = false; b.textContent = "Save Changes"; });
  }
}

// =========================================================================
// 10. ADMIN: PRODUCT CRUD WITH GALLERY PHOTO UPLOAD
// =========================================================================
async function saveProduct(e) {
  e.preventDefault();
  const btn = document.getElementById("save-prod-btn");
  btn.disabled = true;
  btn.textContent = "Saving Product...";

  try {
    const id = document.getElementById("edit-product-id").value;
    let imageUrl = document.getElementById("prod-image-url").value;
    const file = document.getElementById("prod-image-file").files[0];

    if (file) {
      imageUrl = await uploadGalleryImage(file, "products");
    }

    const payload = {
      name: document.getElementById("prod-name").value.trim(),
      price: parseFloat(document.getElementById("prod-price").value),
      description: document.getElementById("prod-desc").value.trim(),
      image_url: imageUrl,
      in_stock: document.getElementById("prod-stock").value === "true"
    };

    if (id) {
      const { error } = await supabaseClient.from("products").update(payload).eq("id", id);
      if (error) throw error;
      showToast("Product updated!");
    } else {
      const { error } = await supabaseClient.from("products").insert([payload]);
      if (error) throw error;
      showToast("New product added to store!");
    }

    resetProductForm();
    await loadProducts();
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "Save Product";
  }
}

function editProduct(id) {
  const p = products.find((item) => item.id === id);
  if (!p) return;

  document.getElementById("product-form-title").textContent = "Edit Product";
  document.getElementById("edit-product-id").value = p.id;
  document.getElementById("prod-name").value = p.name;
  document.getElementById("prod-price").value = p.price;
  document.getElementById("prod-desc").value = p.description || "";
  document.getElementById("prod-image-url").value = p.image_url || "";
  document.getElementById("prod-stock").value = String(p.in_stock);
  document.getElementById("prod-current-img-label").textContent = p.image_url ? "Current photo kept unless you upload a new one." : "";
  document.getElementById("cancel-edit-prod-btn").classList.remove("hidden");
  document.getElementById("product-form").scrollIntoView({ behavior: "smooth" });
}

function resetProductForm() {
  document.getElementById("product-form").reset();
  document.getElementById("edit-product-id").value = "";
  document.getElementById("prod-image-url").value = "";
  document.getElementById("prod-current-img-label").textContent = "";
  document.getElementById("product-form-title").textContent = "Add New Stone Craft Product";
  document.getElementById("cancel-edit-prod-btn").classList.add("hidden");
}

async function deleteProduct(id) {
  if (!confirm("Delete this product permanently?")) return;
  const { error } = await supabaseClient.from("products").delete().eq("id", id);
  if (error) alert(error.message);
  else {
    showToast("Product deleted");
    await loadProducts();
  }
}

function renderAdminProductsList() {
  const list = document.getElementById("admin-products-list");
  if (products.length === 0) {
    list.innerHTML = `<p class="hint-text">No products added yet.</p>`;
    return;
  }

  list.innerHTML = products.map((p) => `
    <div class="admin-list-item">
      <div class="admin-prod-left">
        <img src="${p.image_url || 'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=200&q=80'}" alt="" />
        <div>
          <strong>${escapeHtml(p.name)}</strong>
          <div>₹${Number(p.price).toLocaleString("en-IN")} • <em>${p.in_stock ? "In Stock" : "Out of Stock"}</em></div>
        </div>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn-outline-sm" onclick="editProduct('${p.id}')">Edit</button>
        <button class="btn-danger-xs" onclick="deleteProduct('${p.id}')">Delete</button>
      </div>
    </div>
  `).join("");
}

// =========================================================================
// 11. ADMIN: VIEW CUSTOMER ORDERS
// =========================================================================
async function loadOrders() {
  if (!currentUser) return;
  const { data, error } = await supabaseClient
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch orders:", error);
    return;
  }

  const orders = data || [];
  document.getElementById("orders-badge").textContent = orders.length;
  const list = document.getElementById("admin-orders-list");

  if (orders.length === 0) {
    list.innerHTML = `<p class="hint-text">No customer orders yet.</p>`;
    return;
  }

  list.innerHTML = orders.map((o) => {
    const itemsHtml = (o.items || []).map((i) => `${escapeHtml(i.name)} (×${i.qty})`).join(", ");
    const dateStr = new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
    return `
      <div class="order-card">
        <div class="order-top">
          <div>
            <strong>${escapeHtml(o.customer_name)}</strong> (${escapeHtml(o.customer_phone)})
            <div class="hint-text">${dateStr} • Payment ID: <code>${escapeHtml(o.razorpay_payment_id)}</code></div>
          </div>
          <strong style="color:var(--primary-color);font-size:1.1rem;">₹${Number(o.total_amount).toLocaleString("en-IN")}</strong>
        </div>
        <p style="font-size:0.9rem;margin-bottom:6px;"><strong>Items:</strong> ${itemsHtml}</p>
        <p style="font-size:0.88rem;color:#4b5563;"><strong>Ship To:</strong> ${escapeHtml(o.shipping_address)} - PIN: ${escapeHtml(o.pincode)} (${escapeHtml(o.customer_email)})</p>
      </div>
    `;
  }).join("");
}

// =========================================================================
// 12. UTILITIES
// =========================================================================
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 3200);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
