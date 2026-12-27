/* DIY Florest — Complete Standalone Offline Android App Engine */
(function () {
  "use strict";

  const DB_KEY = "diy_florest_apk_db_v1";
  const SESSION_KEY = "diy_florest_apk_session_v1";

  // Compact pure-JS SHA-256 so password checks work on file:// Android WebView without HTTPS crypto.subtle
  function sha256(ascii) {
    function rrot(v, a) { return (v >>> a) | (v << (32 - a)); }
    var m = Math.pow, mp = m(2, 32), l = "length", i, j, res = "";
    var w = [], abl = ascii[l] * 8;
    var h = [], k = [], pc = 0, ic = {};
    for (var c = 2; pc < 64; c++) {
      if (!ic[c]) {
        for (i = 0; i < 313; i += c) ic[i] = c;
        h[pc] = (m(c, 0.5) * mp) | 0;
        k[pc++] = (m(c, 1 / 3) * mp) | 0;
      }
    }
    ascii += "\x80";
    while ((ascii[l] % 64) - 56) ascii += "\x00";
    for (i = 0; i < ascii[l]; i++) {
      j = ascii.charCodeAt(i);
      w[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    w[w[l]] = (abl / mp) | 0;
    w[w[l]] = abl;
    for (j = 0; j < w[l]; ) {
      var ww = w.slice(j, (j += 16)), oh = h;
      h = h.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = ww[i - 15], w2 = ww[i - 2];
        var a = h[0], e = h[4];
        var t1 = h[7] + (rrot(e, 6) ^ rrot(e, 11) ^ rrot(e, 25)) + ((e & h[5]) ^ (~e & h[6])) + k[i] +
          (ww[i] = i < 16 ? ww[i] : (ww[i - 16] + (rrot(w15, 7) ^ rrot(w15, 18) ^ (w15 >>> 3)) + ww[i - 7] + (rrot(w2, 17) ^ rrot(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rrot(a, 2) ^ rrot(a, 13) ^ rrot(a, 22)) + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
        h = [(t1 + t2) | 0].concat(h);
        h[4] = (h[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) h[i] = (h[i] + oh[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (h[i] >> (j * 8)) & 255;
        res += (b < 16 ? 0 : "") + b.toString(16);
      }
    }
    return res;
  }

  function hashPw(pw) {
    return sha256(window.DF_SEED.salt + ":" + String(pw));
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function inr(n) {
    var v = Number(n || 0);
    return "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: v % 1 === 0 ? 0 : 2 });
  }

  function round2(n) {
    return Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
  }

  function uid(prefix) {
    return prefix + "_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  function genRefCode(db) {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    for (var attempt = 0; attempt < 25; attempt++) {
      var code = "FLOR";
      for (var i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
      if (!db.users.some(function (u) { return u.referral_code === code; })) return code;
    }
    return "FLOR" + Date.now().toString(36).slice(-5).toUpperCase();
  }

  function fmtDate(iso) {
    if (!iso) return "—";
    try { return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
    catch (e) { return iso; }
  }

  function loadDB() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        // Ensure seeded root admin always exists
        var seedAdmin = window.DF_SEED.users[0];
        if (!parsed.users.some(function (u) { return u.email.toLowerCase() === seedAdmin.email.toLowerCase(); })) {
          parsed.users.unshift(JSON.parse(JSON.stringify(seedAdmin)));
        }
        parsed.users.forEach(function (u) {
          if (typeof u.recovery_pin_hash !== "string") u.recovery_pin_hash = "";
          if (typeof u.pending_reset_hash !== "string") u.pending_reset_hash = "";
          if (u.reset_requested_at === undefined) u.reset_requested_at = null;
        });
        return parsed;
      }
    } catch (e) {}
    var fresh = JSON.parse(JSON.stringify(window.DF_SEED));
    saveDB(fresh);
    return fresh;
  }

  function saveDB(next) {
    db = next;
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
      return true;
    } catch (e) {
      toast("Storage full! Please remove an old custom photo or use a built-in photo.", true);
      return false;
    }
  }

  var PRESET_IMAGES = [
    { path: "images/bouquet-rose-tulip.jpg", label: "Rose & Tulip Bouquet" },
    { path: "images/bouquet-terracotta-peony.jpg", label: "Terracotta Peony" },
    { path: "images/bouquet-lavender-sage.jpg", label: "Lavender & Sage Wrap" },
    { path: "images/hero-bouquet.jpg", label: "Garden Meadow Bouquet" },
    { path: "images/bouquet-mini-daisy.jpg", label: "Mini Daisy Bundle" },
    { path: "images/artisan-process.jpg", label: "Single Rose Stem" },
    { path: "images/gift-potted-sunflower.jpg", label: "Potted Sunflower" },
    { path: "images/gift-lily-frame.jpg", label: "Lily Shadow-Box Frame" },
    { path: "images/decor-terracotta-vase.jpg", label: "Terracotta Vase Poppy" },
    { path: "images/decor-wreath-botanical.jpg", label: "Sage Brass Wreath" },
    { path: "images/accessories-charms.jpg", label: "Claw Clips & Charms" },
    { path: "images/custom-gift-box.jpg", label: "Keepsake Gift Box" }
  ];

  function compressImageFile(file, onDone) {
    if (!file || !String(file.type || "").startsWith("image/")) {
      toast("Please select a valid image file.", true);
      return;
    }
    var reader = new FileReader();
    reader.onload = function (ev) {
      var dataUrl = ev.target && ev.target.result;
      if (!dataUrl) { toast("Could not read image.", true); return; }
      var img = new Image();
      img.onload = function () {
        try {
          var maxDim = 640;
          var w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, w);
          canvas.height = Math.max(1, h);
          var cctx = canvas.getContext("2d");
          cctx.fillStyle = "#FAF7F0";
          cctx.fillRect(0, 0, canvas.width, canvas.height);
          cctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var compressed = canvas.toDataURL("image/jpeg", 0.72);
          onDone(compressed);
        } catch (err) {
          toast("Could not compress photo on this device.", true);
        }
      };
      img.onerror = function () { toast("Invalid image format.", true); };
      img.src = dataUrl;
    };
    reader.onerror = function () { toast("Failed to load image file.", true); };
    reader.readAsDataURL(file);
  }

  var db = loadDB();
  var session = null; // { userId, role, isGuest }
  try {
    var sRaw = localStorage.getItem(SESSION_KEY);
    if (sRaw) session = JSON.parse(sRaw);
  } catch (e) {}

  var ui = {
    loginRole: "admin", // "admin" | "customer"
    adminAuthMode: "login", // "login" | "forgot"
    customerAuthMode: "login", // "login" | "request" | "forgot"
    loginError: "",
    loginOk: "",
    tab: "home", // customer: home, shop, cart, orders, refer | admin: overview, orders, users, commissions, products, settings
    search: "",
    catFilter: "all",
    couponCode: "",
    referralInput: "",
    useWallet: false,
    checkoutDraft: { name: "", phone: "", email: "", note: "" },
    newProdImage: "",
    newProdPreset: "images/bouquet-rose-tulip.jpg",
    newProdDraft: { name: "", price: "", sku: "", cat: "", desc: "", stock: "10", mto: true, lead: "3" },
    editProdImage: "",
    editProdPreset: "",
    lastOrderId: null,
    modalHtml: null
  };

  function getUser() {
    if (!session || session.isGuest) return null;
    return db.users.find(function (u) { return u.id === session.userId && u.is_active && u.approval_status === "approved"; }) || null;
  }

  function setSession(s) {
    session = s;
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  function toast(msg, isErr) {
    var root = document.getElementById("toast-root");
    root.innerHTML = '<div class="toast ' + (isErr ? "err" : "") + '">' + esc(msg) + "</div>";
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(function () { root.innerHTML = ""; }, 3000);
  }

  function openModal(html) {
    ui.modalHtml = html;
    renderModal();
  }

  function closeModal() {
    ui.modalHtml = null;
    renderModal();
  }

  function renderModal() {
    var m = document.getElementById("modal-root");
    if (!ui.modalHtml) { m.innerHTML = ""; return; }
    m.innerHTML = '<div class="modal-backdrop" onclick="if(event.target===this)DF.closeModal()"><div class="modal-sheet">' + ui.modalHtml + "</div></div>";
  }

  function catName(id) {
    var c = db.categories.find(function (x) { return x.id === id; });
    return c ? c.name : "Handmade";
  }

  function userBalances(userId) {
    var pending = 0, available = 0, collected = 0, creditUsed = 0;
    db.commissions.forEach(function (c) {
      if (c.referrer_user_id !== userId) return;
      var amt = Number(c.commission_amount || 0);
      if (c.status === "pending") pending += amt;
      else if (c.status === "approved") available += amt;
      else if (c.status === "paid") {
        if (c.settlement_type === "order_credit") creditUsed += amt;
        else collected += amt;
      }
    });
    return {
      pending: round2(pending),
      available: round2(available),
      collected: round2(collected),
      creditUsed: round2(creditUsed)
    };
  }

  function resolveRateForUser(referrerUser) {
    if (referrerUser && referrerUser.custom_commission_type && referrerUser.custom_commission_value !== null && referrerUser.custom_commission_value !== "") {
      return { type: referrerUser.custom_commission_type, value: Number(referrerUser.custom_commission_value) };
    }
    return {
      type: db.settings.default_commission_type || "percent",
      value: Number(db.settings.default_commission_value || 10)
    };
  }

  function logoSvg() {
    return '<svg width="24" height="24" viewBox="0 0 40 40" fill="none" aria-hidden="true">' +
      '<path d="M20 32V16" stroke="#FAF7F0" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M20 26C15.5 25.5 13 22 13 19C16.5 19.5 19.5 22 20 26Z" stroke="#FAF7F0" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M20 24C24.2 23.5 26.8 20.5 27 17.5C23.5 18 20.7 20.5 20 24Z" stroke="#FAF7F0" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M20 16.5C17.2 14.2 16.8 10 20 7.5C23.2 10 22.8 14.2 20 16.5Z" stroke="#D8A7A7" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M20 16.5C16.8 16.2 13.5 14 13.8 10.5C16.8 10.8 19.2 13.5 20 16.5Z" stroke="#D8A7A7" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M20 16.5C23.2 16.2 26.5 14 26.2 10.5C23.2 10.8 20.8 13.5 20 16.5Z" stroke="#D8A7A7" stroke-width="1.8" stroke-linejoin="round"/>' +
      "</svg>";
  }

  // ==================== VIEWS ====================
  function renderLogin() {
    var isAdmin = ui.loginRole === "admin";
    return '<div class="login-shell">' +
      '<div class="login-hero">' +
        '<img src="images/hero-bouquet.jpg" alt="DIY Florest" />' +
        '<div class="login-hero-overlay">' +
          '<div class="logo-row">' +
            '<div class="logo-mark">' + logoSvg() + '</div>' +
            '<div><div class="login-brand">DIY Florest</div><div class="login-sub">Handmade Studio · India</div></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="login-card">' +
        '<h1 class="serif" style="font-size:26px;margin-bottom:4px;">Welcome</h1>' +
        '<p class="muted" style="margin:0 0 16px;">Select your role below to open your page directly.</p>' +
        '<div class="role-tabs">' +
          '<button type="button" class="role-tab ' + (isAdmin ? "active" : "") + '" onclick="DF.setLoginRole(\'admin\')">🛡️ Admin Login</button>' +
          '<button type="button" class="role-tab ' + (!isAdmin ? "active" : "") + '" onclick="DF.setLoginRole(\'customer\')">🛍️ Customer Login</button>' +
        '</div>' +
        (ui.loginError ? '<div class="card" style="background:var(--danger-bg);border-color:#E8BDB7;color:var(--danger);font-size:12px;padding:10px 12px;">' + esc(ui.loginError) + '</div>' : '') +
        (ui.loginOk ? '<div class="card" style="background:var(--ok-bg);border-color:var(--sage);color:var(--forest);font-size:12px;padding:10px 12px;">' + esc(ui.loginOk) + '</div>' : '') +

        (isAdmin ? (
          ui.adminAuthMode === "login" ? (
            '<form onsubmit="return DF.doLogin(event, \'admin\')">' +
              '<div class="field"><label for="adm-email">Admin Email</label><input id="adm-email" class="input" type="email" required value="avilashku2234s@gmail.com" autocomplete="username" /></div>' +
              '<div class="field"><label for="adm-pass">Password</label><input id="adm-pass" class="input" type="password" required placeholder="Enter admin password" autocomplete="current-password" /></div>' +
              '<button type="submit" class="btn btn-primary btn-block" style="margin-top:4px;">Open Admin Panel →</button>' +
              '<button type="button" class="btn btn-block" style="background:transparent;color:var(--forest);font-size:12px;margin-top:6px;" onclick="DF.setAdmMode(\'forgot\')">Forgot Password?</button>' +
            '</form>'
          ) : (
            '<form onsubmit="return DF.resetAdminWithPin(event)">' +
              '<p class="muted" style="margin:0 0 10px;font-size:12px;">Reset your offline Admin password using the <strong>Recovery PIN</strong> you set under <strong>Admin → Shop → Security</strong>.</p>' +
              '<div class="field"><label for="ar-email">Admin Email *</label><input id="ar-email" class="input" type="email" required value="avilashku2234s@gmail.com" /></div>' +
              '<div class="field"><label for="ar-pin">Recovery PIN (4–8 digits) *</label><input id="ar-pin" class="input" type="password" inputmode="numeric" pattern="[0-9]{4,8}" required placeholder="Enter Recovery PIN" /></div>' +
              '<div class="field"><label for="ar-new">New Password (8+ chars) *</label><input id="ar-new" class="input" type="password" minlength="8" required placeholder="Create new password" /></div>' +
              '<div class="field"><label for="ar-conf">Confirm New Password *</label><input id="ar-conf" class="input" type="password" minlength="8" required placeholder="Re-enter new password" /></div>' +
              '<button type="submit" class="btn btn-primary btn-block" style="margin-bottom:8px;">Reset Admin Password</button>' +
              '<button type="button" class="btn btn-secondary btn-block" onclick="DF.setAdmMode(\'login\')">← Back to Admin Login</button>' +
            '</form>'
          )
        ) : ui.customerAuthMode === "login" ? (
          '<form onsubmit="return DF.doLogin(event, \'customer\')">' +
            '<div class="field"><label for="cus-email">Customer Email</label><input id="cus-email" class="input" type="email" required placeholder="your@email.com" autocomplete="username" /></div>' +
            '<div class="field"><label for="cus-pass">Password</label><input id="cus-pass" class="input" type="password" required placeholder="Enter your password" autocomplete="current-password" /></div>' +
            '<button type="submit" class="btn btn-primary btn-block" style="margin-top:4px;">Open Customer Page →</button>' +
            '<button type="button" class="btn btn-block" style="background:transparent;color:var(--forest);font-size:12px;margin-top:4px;" onclick="DF.setCusMode(\'forgot\')">Forgot Password?</button>' +
          '</form>' +
          '<div class="divider"></div>' +
          '<button type="button" class="btn btn-secondary btn-block" onclick="DF.guestShop()" style="margin-bottom:8px;">Browse Shop &amp; Reserve Pickup as Guest</button>' +
          '<button type="button" class="btn btn-block" style="background:transparent;color:var(--forest);font-size:12px;" onclick="DF.setCusMode(\'request\')">New Customer? Request Account (Admin Approval)</button>'
        ) : ui.customerAuthMode === "forgot" ? (
          '<form onsubmit="return DF.requestPasswordReset(event)">' +
            '<p class="muted" style="margin:0 0 10px;font-size:12px;">Enter your registered email, mobile number &amp; new password. Admin will verify and approve your reset request.</p>' +
            '<div class="field"><label for="fp-email">Registered Email *</label><input id="fp-email" class="input" type="email" required placeholder="your@email.com" /></div>' +
            '<div class="field"><label for="fp-phone">Registered 10-Digit Mobile *</label><input id="fp-phone" class="input" type="tel" required pattern="[6-9][0-9]{9}" placeholder="9876543210" /></div>' +
            '<div class="field"><label for="fp-new">New Password (8+ chars) *</label><input id="fp-new" class="input" type="password" minlength="8" required placeholder="New password" /></div>' +
            '<div class="field"><label for="fp-conf">Confirm New Password *</label><input id="fp-conf" class="input" type="password" minlength="8" required placeholder="Confirm new password" /></div>' +
            '<button type="submit" class="btn btn-primary btn-block" style="margin-bottom:8px;">Send Reset Request to Admin</button>' +
            '<button type="button" class="btn btn-secondary btn-block" onclick="DF.setCusMode(\'login\')">← Back to Customer Login</button>' +
          '</form>'
        ) : (
          '<form onsubmit="return DF.requestAccount(event)">' +
            '<p class="muted" style="margin:0 0 10px;">Only the DIY Florest Admin can approve or create accounts. Submit your request below:</p>' +
            '<div class="field"><label>Full Name *</label><input id="rq-name" class="input" required /></div>' +
            '<div class="field"><label>Email *</label><input id="rq-email" class="input" type="email" required /></div>' +
            '<div class="field"><label>10-Digit Mobile *</label><input id="rq-phone" class="input" type="tel" required pattern="[6-9][0-9]{9}" /></div>' +
            '<div class="field"><label>Password (8+ chars) *</label><input id="rq-pass" class="input" type="password" minlength="8" required /></div>' +
            '<button type="submit" class="btn btn-primary btn-block" style="margin-bottom:8px;">Send Request to Admin</button>' +
            '<button type="button" class="btn btn-secondary btn-block" onclick="DF.setCusMode(\'login\')">← Back to Customer Login</button>' +
          '</form>'
        )) +
        '<p class="muted" style="text-align:center;margin-top:18px;font-size:11px;">Offline-Ready Standalone App · Shop Pickup Mode · Zero Online Payments</p>' +
      '</div></div>';
  }

  function renderCartCount() {
    return db.cart.reduce(function (s, i) { return s + Number(i.qty || 0); }, 0);
  }

  function renderCustomerShell() {
    var user = getUser();
    var cCount = renderCartCount();
    var body = "";
    if (ui.tab === "home") body = renderCusHome(user);
    else if (ui.tab === "shop") body = renderCusShop();
    else if (ui.tab === "cart") body = renderCusCart(user);
    else if (ui.tab === "orders") body = renderCusOrders(user);
    else if (ui.tab === "refer") body = renderCusRefer(user);

    return '<header class="topbar">' +
      '<div><div class="topbar-title">DIY Florest</div><div class="topbar-sub">' + (user ? esc(user.name) : "Shop Pickup Store") + '</div></div>' +
      '<div class="topbar-actions">' +
        '<button type="button" class="icon-btn" onclick="DF.setTab(\'cart\')">Bag' + (cCount > 0 ? '<span class="badge-dot">' + cCount + '</span>' : '') + '</button>' +
        '<button type="button" class="icon-btn" onclick="DF.logout()">' + (user ? "Logout" : "Login") + '</button>' +
      '</div>' +
    '</header>' +
    '<main class="content">' + body + '</main>' +
    '<nav class="bottom-nav">' +
      navBtn("home", "🏠", "Home") +
      navBtn("shop", "🌸", "Shop") +
      navBtn("cart", "🛍️", "Bag" + (cCount ? " (" + cCount + ")" : "")) +
      navBtn("orders", "🧾", "Orders") +
      navBtn("refer", "🎁", "Refer") +
    '</nav>';
  }

  function navBtn(id, ico, label) {
    return '<button type="button" class="nav-item ' + (ui.tab === id ? "active" : "") + '" onclick="DF.setTab(\'' + id + '\')">' +
      '<span class="ico">' + ico + '</span><span>' + esc(label) + '</span></button>';
  }

  function renderProductCard(p) {
    return '<article class="prod-card" onclick="DF.openProduct(\'' + esc(p.id) + '\')">' +
      '<div class="prod-img-wrap">' +
        '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" />' +
        '<span class="prod-tag">' + (p.mto ? "Made to Order" : "Ready") + '</span>' +
      '</div>' +
      '<div class="prod-body">' +
        '<div class="prod-cat">' + esc(catName(p.cat)) + '</div>' +
        '<div class="prod-title">' + esc(p.name) + '</div>' +
        '<div class="row" style="margin-top:auto;padding-top:4px;">' +
          '<span class="prod-price">' + inr(p.price) + '</span>' +
          '<button type="button" class="btn btn-primary btn-sm" style="padding:5px 10px;min-height:30px;font-size:11px;" onclick="event.stopPropagation();DF.addToCart(\'' + esc(p.id) + '\')">+ Bag</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderCusHome(user) {
    var bal = user ? userBalances(user.id) : null;
    return '<div class="hero-banner">' +
        '<img src="images/hero-bouquet.jpg" alt="Hero" />' +
        '<div class="hero-banner-text">' +
          '<div style="font-size:9px;text-transform:uppercase;letter-spacing:0.18em;color:var(--forest);font-weight:700;">Handmade in India</div>' +
          '<h1 class="serif" style="font-size:25px;line-height:1.12;margin:5px 0 6px;">Handmade with Love, Made to Last.</h1>' +
          '<p class="muted" style="font-size:11px;margin:0 0 10px;color:#3d3932;">Reserve online · Inspect &amp; pick up at our shop.</p>' +
          '<button type="button" class="btn btn-primary btn-sm" style="width:fit-content;" onclick="DF.setTab(\'shop\')">Shop Bouquets →</button>' +
        '</div>' +
      '</div>' +
      (bal && bal.available > 0 ? (
        '<div class="card-forest row" onclick="DF.setTab(\'refer\')" style="cursor:pointer;">' +
          '<div><div style="font-size:10px;letter-spacing:0.14em;text-transform:uppercase;color:var(--rose);">Available Commission</div>' +
          '<div class="serif" style="font-size:26px;">' + inr(bal.available) + '</div></div>' +
          '<button type="button" class="btn btn-sm" style="background:var(--ivory);color:var(--forest);">Use / Collect →</button>' +
        '</div>'
      ) : '') +
      '<div class="card-cream">' +
        '<div class="row"><div><strong style="font-size:13px;">📍 ' + esc(db.settings.shop_name) + '</strong>' +
        '<p class="muted" style="margin:3px 0 0;">' + esc(db.settings.business_address) + '<br/>' + esc(db.settings.support_hours) + '</p></div></div>' +
        (db.settings.shop_maps_url ? '<a href="' + esc(db.settings.shop_maps_url) + '" class="btn btn-secondary btn-sm" style="margin-top:9px;">Open Google Maps</a>' : '') +
      '</div>' +
      '<div class="row" style="margin:14px 0 9px;"><h2 class="serif" style="font-size:22px;">Featured Blooms</h2><button type="button" style="background:none;border:0;color:var(--forest);font-size:12px;font-weight:600;" onclick="DF.setTab(\'shop\')">See All →</button></div>' +
      '<div class="prod-grid">' + db.products.slice(0, 6).map(renderProductCard).join("") + '</div>';
  }

  function shopResultsHtml() {
    var list = db.products.filter(function (p) {
      if (ui.catFilter !== "all" && p.cat !== ui.catFilter) return false;
      if (ui.search.trim()) {
        var q = ui.search.trim().toLowerCase();
        return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || catName(p.cat).toLowerCase().includes(q);
      }
      return true;
    });
    return list.length
      ? '<div class="prod-grid">' + list.map(renderProductCard).join("") + '</div>'
      : '<div class="card" style="text-align:center;padding:30px;">No matching handmade items found.</div>';
  }

  function renderCusShop() {
    return '<div class="field"><input id="shop-search" class="input" type="search" placeholder="Search bouquets, mini, sunflower, gifts..." value="' + esc(ui.search) + '" oninput="DF.setSearch(this.value)" /></div>' +
      '<div class="chips">' +
        '<button type="button" class="chip ' + (ui.catFilter === "all" ? "active" : "") + '" onclick="DF.setCat(\'all\')">All (' + db.products.length + ')</button>' +
        db.categories.map(function (c) {
          return '<button type="button" class="chip ' + (ui.catFilter === c.id ? "active" : "") + '" onclick="DF.setCat(\'' + esc(c.id) + '\')">' + esc(c.name) + '</button>';
        }).join("") +
      '</div>' +
      '<div id="shop-results">' + shopResultsHtml() + '</div>';
  }

  function calcCartTotals(user) {
    var subtotal = 0;
    db.cart.forEach(function (ci) {
      var p = db.products.find(function (x) { return x.id === ci.productId; });
      if (p) subtotal += Number(p.price) * Number(ci.qty);
    });
    subtotal = round2(subtotal);
    var discount = 0, appliedCoupon = null;
    if (ui.couponCode) {
      var cp = db.coupons.find(function (c) { return c.active && c.code.toUpperCase() === ui.couponCode.toUpperCase(); });
      if (cp && subtotal >= Number(cp.minOrder || 0)) {
        appliedCoupon = cp.code;
        discount = cp.type === "percent" ? round2(subtotal * cp.value / 100) : round2(Math.min(subtotal, cp.value));
      }
    }
    var tax = db.settings.tax_enabled ? round2((subtotal - discount) * Number(db.settings.tax_rate_percent || 0) / 100) : 0;
    var netBeforeWallet = round2(Math.max(0, subtotal - discount + tax));
    var avail = user ? userBalances(user.id).available : 0;
    var walletUsed = user && ui.useWallet ? round2(Math.min(avail, netBeforeWallet)) : 0;
    var total = round2(Math.max(0, netBeforeWallet - walletUsed));
    return { subtotal: subtotal, discount: discount, appliedCoupon: appliedCoupon, tax: tax, avail: avail, walletUsed: walletUsed, total: total };
  }

  function renderCusCart(user) {
    if (!db.cart.length) {
      return '<div class="card" style="text-align:center;padding:36px 20px;">' +
        '<div style="font-size:38px;">🛍️</div>' +
        '<h2 class="serif" style="font-size:26px;margin:8px 0 6px;">Your bag is empty</h2>' +
        '<p class="muted" style="margin:0 0 16px;">Add handmade pipe cleaner bouquets &amp; reserve for shop pickup.</p>' +
        '<button type="button" class="btn btn-primary" onclick="DF.setTab(\'shop\')">Browse Shop</button>' +
      '</div>';
    }
    var t = calcCartTotals(user);
    return '<h2 class="serif" style="font-size:25px;margin-bottom:10px;">Bag &amp; Shop Pickup Reservation</h2>' +
      db.cart.map(function (ci) {
        var p = db.products.find(function (x) { return x.id === ci.productId; });
        if (!p) return "";
        return '<div class="card row" style="align-items:flex-start;">' +
          '<img src="' + esc(p.image) + '" style="width:62px;height:78px;border-radius:10px;object-fit:cover;flex-shrink:0;" />' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="serif" style="font-size:17px;">' + esc(p.name) + '</div>' +
            '<div class="muted">' + inr(p.price) + (ci.note ? ' · Note: ' + esc(ci.note) : '') + '</div>' +
            '<div class="row" style="margin-top:8px;">' +
              '<div class="row" style="gap:6px;background:var(--cream);border-radius:999px;padding:3px 8px;">' +
                '<button type="button" style="border:0;background:none;font-size:16px;padding:0 6px;" onclick="DF.cartQty(\'' + esc(ci.id) + '\', -1)">−</button>' +
                '<strong style="font-size:13px;">' + ci.qty + '</strong>' +
                '<button type="button" style="border:0;background:none;font-size:16px;padding:0 6px;" onclick="DF.cartQty(\'' + esc(ci.id) + '\', 1)">+</button>' +
              '</div>' +
              '<strong>' + inr(p.price * ci.qty) + '</strong>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join("") +
      '<form onsubmit="return DF.placeOrder(event)" class="card">' +
        '<h3 class="serif" style="font-size:20px;margin-bottom:10px;">Confirm Pickup Details</h3>' +
        '<div class="field"><label>Full Name *</label><input id="co-name" class="input" required value="' + esc(ui.checkoutDraft.name || (user ? user.name : "")) + '" oninput="DF.syncDraft()" /></div>' +
        '<div class="field"><label>10-Digit Mobile *</label><input id="co-phone" class="input" type="tel" required pattern="[6-9][0-9]{9}" value="' + esc(ui.checkoutDraft.phone || (user ? user.phone : "")) + '" oninput="DF.syncDraft()" placeholder="9876543210" /></div>' +
        '<div class="field"><label>Email *</label><input id="co-email" class="input" type="email" required value="' + esc(ui.checkoutDraft.email || (user ? user.email : "")) + '" oninput="DF.syncDraft()" /></div>' +
        '<div class="field"><label>Have a Referral Code? (Optional)</label><input id="co-ref" class="input" value="' + esc(ui.referralInput) + '" oninput="DF.setRefInput(this.value)" placeholder="e.g. FLOR8K2P" style="text-transform:uppercase;" /></div>' +
        '<div class="field"><label>Coupon Code (Optional)</label><div class="row"><input id="co-cpn" class="input" value="' + esc(ui.couponCode) + '" placeholder="WELCOME10" style="text-transform:uppercase;" /><button type="button" class="btn btn-secondary btn-sm" onclick="DF.applyCoupon()">Apply</button></div></div>' +
        (user && t.avail > 0 ? (
          '<label class="card-cream row" style="cursor:pointer;justify-content:flex-start;gap:10px;padding:12px;">' +
            '<input type="checkbox" ' + (ui.useWallet ? "checked" : "") + ' onchange="DF.toggleWallet(this.checked)" style="width:18px;height:18px;accent-color:var(--forest);" />' +
            '<span class="small"><strong>Use Referral Commission (' + inr(t.avail) + ' available)</strong><br/><span class="muted">Reduce bill by up to ' + inr(Math.min(t.avail, t.subtotal - t.discount + t.tax)) + '</span></span>' +
          '</label>'
        ) : '') +
        '<div class="field"><label>Pickup Note (Optional)</label><input id="co-note" class="input" value="' + esc(ui.checkoutDraft.note) + '" oninput="DF.syncDraft()" placeholder="e.g. Will visit tomorrow evening" /></div>' +
        '<div class="divider"></div>' +
        '<div class="row small" style="margin-bottom:4px;"><span class="muted">Subtotal</span><span>' + inr(t.subtotal) + '</span></div>' +
        (t.discount > 0 ? '<div class="row small" style="color:var(--forest);margin-bottom:4px;"><span>Coupon (' + esc(t.appliedCoupon) + ')</span><span>−' + inr(t.discount) + '</span></div>' : '') +
        (t.tax > 0 ? '<div class="row small" style="margin-bottom:4px;"><span class="muted">Tax (' + esc(db.settings.tax_rate_percent) + '%)</span><span>' + inr(t.tax) + '</span></div>' : '') +
        '<div class="row small" style="margin-bottom:4px;"><span class="muted">Shop Pickup Fee</span><span style="color:var(--forest);font-weight:600;">Free</span></div>' +
        (t.walletUsed > 0 ? '<div class="row small" style="color:var(--forest);font-weight:600;margin-bottom:4px;"><span>Commission Credit</span><span>−' + inr(t.walletUsed) + '</span></div>' : '') +
        '<div class="row" style="font-size:16px;font-weight:700;margin:8px 0 12px;"><span>Pay at Shop Counter</span><span style="color:var(--forest);">' + inr(t.total) + '</span></div>' +
        '<button type="submit" class="btn btn-primary btn-block">Confirm Order for Shop Pickup</button>' +
      '</form>';
  }

  function renderInvoiceHtml(o) {
    return '<div class="invoice-box">' +
      '<div class="row" style="align-items:flex-start;">' +
        '<div><div class="serif" style="font-size:22px;color:var(--forest);">DIY Florest</div><div class="muted" style="font-size:11px;">' + esc(db.settings.shop_name) + '<br/>' + esc(db.settings.business_address) + (db.settings.shop_landmark ? '<br/>Landmark: ' + esc(db.settings.shop_landmark) : '') + (db.settings.gstin ? '<br/>GSTIN: ' + esc(db.settings.gstin) : '') + '</div></div>' +
        '<div style="text-align:right;"><div style="font-size:10px;text-transform:uppercase;color:var(--muted);">Invoice</div><strong style="font-size:14px;">' + esc(o.invoice_number || "INV-" + o.order_number) + '</strong><br/><span class="pill pill-ok" style="margin-top:4px;">Paid at Shop</span></div>' +
      '</div>' +
      '<div class="divider"></div>' +
      '<div class="small"><strong>Billed To:</strong> ' + esc(o.customer_name) + '<br/><span class="muted">Ph: ' + esc(o.customer_phone) + ' · ' + esc(o.customer_email) + '</span><br/><span class="muted">Picked Up: ' + fmtDate(o.pickup_confirmed_at || o.created_at) + '</span></div>' +
      '<table class="invoice-table"><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>' +
        o.items.map(function (it) {
          return '<tr><td>' + esc(it.name) + '</td><td>' + it.qty + '</td><td>' + inr(it.lineSubtotal) + '</td></tr>';
        }).join("") +
      '</tbody></table>' +
      '<div class="row small" style="margin-top:8px;"><span class="muted">Subtotal</span><span>' + inr(o.subtotal) + '</span></div>' +
      (o.discount > 0 ? '<div class="row small" style="color:var(--forest);"><span>Discount</span><span>−' + inr(o.discount) + '</span></div>' : '') +
      (o.tax > 0 ? '<div class="row small"><span class="muted">Tax</span><span>' + inr(o.tax) + '</span></div>' : '') +
      (o.commission_redeemed > 0 ? '<div class="row small" style="color:var(--forest);"><span>Commission Credit</span><span>−' + inr(o.commission_redeemed) + '</span></div>' : '') +
      '<div class="row" style="font-weight:700;font-size:15px;margin-top:6px;padding-top:6px;border-top:1px solid var(--line);"><span>Total Paid</span><span style="color:var(--forest);">' + inr(o.total) + '</span></div>' +
      '<button type="button" class="btn btn-primary btn-block btn-sm no-print" style="margin-top:14px;" onclick="DF.print()">🖨️ Print / Save PDF Invoice</button>' +
    '</div>';
  }

  function renderCusOrders(user) {
    var list = db.orders.filter(function (o) {
      if (user) return o.user_id === user.id || o.customer_email.toLowerCase() === user.email.toLowerCase();
      return o.id === ui.lastOrderId;
    });
    if (!list.length) {
      return '<div class="card" style="text-align:center;padding:34px 18px;"><h2 class="serif" style="font-size:24px;">No pickup orders yet</h2><p class="muted">Your reserved orders and shop invoices will appear here.</p><button type="button" class="btn btn-primary btn-sm" onclick="DF.setTab(\'shop\')">Shop Now</button></div>';
    }
    return '<h2 class="serif" style="font-size:25px;margin-bottom:10px;">My Pickup Orders &amp; Invoices</h2>' +
      list.map(function (o) {
        var pillClass = o.status === "completed" ? "pill-ok" : o.status === "cancelled" ? "pill-bad" : "pill-warn";
        return '<div class="card">' +
          '<div class="row"><div><strong class="serif" style="font-size:19px;">' + esc(o.order_number) + '</strong><div class="muted">' + fmtDate(o.created_at) + '</div></div><span class="pill ' + pillClass + '">' + esc(o.status.replace(/_/g, " ")) + '</span></div>' +
          '<div class="small" style="margin:8px 0;">' + o.items.map(function (i) { return esc(i.name) + " × " + i.qty; }).join(", ") + '</div>' +
          '<div class="card-cream small" style="padding:10px;"><strong>📍 Pickup Shop:</strong> ' + esc(db.settings.shop_name) + ' — ' + esc(db.settings.business_address) +
            (db.settings.shop_maps_url ? '<br/><a href="' + esc(db.settings.shop_maps_url) + '" style="color:var(--forest);font-weight:600;">Open Google Maps →</a>' : '') + '</div>' +
          '<div class="row"><strong>' + inr(o.total) + '</strong>' +
            (o.status === "completed"
              ? '<button type="button" class="btn btn-primary btn-sm" onclick="DF.viewInvoice(\'' + esc(o.id) + '\')">View / Print Invoice</button>'
              : '<span class="muted">Invoice unlocks on pickup</span>') +
          '</div>' +
        '</div>';
      }).join("");
  }

  function renderCusRefer(user) {
    if (!user) {
      return '<div class="card" style="text-align:center;padding:30px 18px;"><h2 class="serif" style="font-size:25px;">Refer &amp; Earn Wallet</h2><p class="muted" style="margin:8px 0 14px;">Sign in with your admin-approved customer account to view your referral code &amp; commission balance.</p><button type="button" class="btn btn-primary" onclick="DF.logout()">Go to Login</button></div>';
    }
    var bal = userBalances(user.id);
    var rate = resolveRateForUser(user);
    var myComms = db.commissions.filter(function (c) { return c.referrer_user_id === user.id; });
    var waMsg = encodeURIComponent("Visit DIY Florest for handmade pipe cleaner bouquets! Use my referral code: " + user.referral_code);

    return '<div class="card-forest">' +
        '<div style="font-size:10px;text-transform:uppercase;letter-spacing:0.18em;color:var(--rose);">My Rate: ' + (rate.type === "percent" ? rate.value + "%" : "₹" + rate.value + "/item") + '</div>' +
        '<div class="serif" style="font-size:32px;letter-spacing:0.1em;margin:4px 0 8px;">' + esc(user.referral_code) + '</div>' +
        '<div class="row-wrap">' +
          '<button type="button" class="btn btn-sm" style="background:var(--ivory);color:var(--forest);" onclick="DF.copyText(\'' + esc(user.referral_code) + '\')">Copy Code</button>' +
          '<a href="https://wa.me/?text=' + waMsg + '" class="btn btn-sm" style="background:var(--sage);color:var(--ink);">Share on WhatsApp</a>' +
        '</div>' +
      '</div>' +
      '<div class="kpi-grid">' +
        '<div class="kpi kpi-ok"><div class="kpi-label">Available Balance</div><div class="kpi-val">' + inr(bal.available) + '</div></div>' +
        '<div class="kpi"><div class="kpi-label">Pending Pickup</div><div class="kpi-val">' + inr(bal.pending) + '</div></div>' +
        '<div class="kpi"><div class="kpi-label">Used on Orders</div><div class="kpi-val">' + inr(bal.creditUsed) + '</div></div>' +
        '<div class="kpi"><div class="kpi-label">Cash Collected</div><div class="kpi-val">' + inr(bal.collected) + '</div></div>' +
      '</div>' +
      '<div class="card-cream">' +
        '<h3 class="serif" style="font-size:20px;margin-bottom:8px;">Use Your Commission</h3>' +
        '<button type="button" class="btn btn-primary btn-block" style="margin-bottom:8px;" onclick="DF.setTab(\'shop\')">1. Buy a New Product Using Credit</button>' +
        '<button type="button" class="btn btn-secondary btn-block" ' + (bal.available <= 0 || user.cash_requested ? "disabled" : "") + ' onclick="DF.requestCash()">' +
          (user.cash_requested ? "2. Cash Requested — Visit Shop Counter" : "2. Collect " + inr(bal.available) + " Cash from Shop") +
        '</button>' +
        '<p class="muted" style="margin:8px 0 0;font-size:11px;">Once Admin taps Collected at the shop counter, your available balance resets to ₹0.</p>' +
      '</div>' +
      '<h3 class="serif" style="font-size:21px;margin:14px 0 8px;">Commission History</h3>' +
      (myComms.length ? myComms.map(function (c) {
        var lbl = c.status === "paid" ? (c.settlement_type === "order_credit" ? "Used on Order" : "Cash Collected") : c.status === "approved" ? "Available" : c.status;
        return '<div class="card row"><div><strong>' + esc(c.order_number) + '</strong><div class="muted">' + esc(c.product_name) + ' · ' + fmtDate(c.created_at) + '</div></div><div style="text-align:right;"><strong style="color:var(--forest);">' + inr(c.commission_amount) + '</strong><br/><span class="pill ' + (c.status === "approved" ? "pill-ok" : "pill-neutral") + '">' + esc(lbl) + '</span></div></div>';
      }).join("") : '<div class="card muted">No commissions yet. Share your code with friends!</div>') +
      '<div class="card" style="margin-top:14px;">' +
        '<h3 class="serif" style="font-size:20px;margin-bottom:6px;">Account &amp; Password</h3>' +
        '<p class="muted" style="margin:0 0 10px;">Logged in as <strong>' + esc(user.email) + '</strong></p>' +
        '<button type="button" class="btn btn-secondary btn-block btn-sm" onclick="DF.openChangePassword()">🔑 Change My Password</button>' +
      '</div>';
  }

  // ==================== ADMIN SHELL ====================
  function renderAdminShell() {
    var body = "";
    if (ui.tab === "overview") body = renderAdmOverview();
    else if (ui.tab === "orders") body = renderAdmOrders();
    else if (ui.tab === "users") body = renderAdmUsers();
    else if (ui.tab === "commissions") body = renderAdmCommissions();
    else if (ui.tab === "products") body = renderAdmProducts();
    else if (ui.tab === "settings") body = renderAdmSettings();

    var pendingCount = db.users.filter(function (u) { return u.approval_status === "pending" || !!u.pending_reset_hash; }).length;

    return '<header class="topbar">' +
      '<div><div class="topbar-title">DIY Florest Admin</div><div class="topbar-sub">Owner Control Panel</div></div>' +
      '<div class="topbar-actions">' +
        '<button type="button" class="icon-btn" onclick="DF.logout()">Logout</button>' +
      '</div>' +
    '</header>' +
    '<main class="content">' + body + '</main>' +
    '<nav class="bottom-nav">' +
      navBtn("overview", "📊", "Home") +
      navBtn("orders", "📦", "Orders") +
      navBtn("users", "👥", "Users" + (pendingCount ? "(" + pendingCount + ")" : "")) +
      navBtn("commissions", "💰", "Payouts") +
      navBtn("settings", "⚙️", "Shop") +
    '</nav>';
  }

  function renderAdmOverview() {
    var completed = db.orders.filter(function (o) { return o.status === "completed"; });
    var pendingOrd = db.orders.filter(function (o) { return o.status === "reserved" || o.status === "ready_for_pickup"; });
    var rev = round2(completed.reduce(function (s, o) { return s + Number(o.total || 0); }, 0));
    var dueComm = round2(db.commissions.filter(function (c) { return c.status === "approved"; }).reduce(function (s, c) { return s + Number(c.commission_amount); }, 0));
    var pendingUsers = db.users.filter(function (u) { return u.approval_status === "pending" || !!u.pending_reset_hash; }).length;
    var me = getUser();

    return (me && !me.recovery_pin_hash ? (
        '<div class="card" style="background:#FFF8E7;border-color:#E7CFA0;font-size:12px;">' +
          '<strong>Security Tip:</strong> Set a <strong>Recovery PIN</strong> inside <strong>Shop → Security</strong> so you can use <em>Forgot Password</em> anytime.' +
          ' <button type="button" style="background:none;border:0;color:var(--forest);font-weight:700;padding:0;text-decoration:underline;" onclick="DF.setTab(\'settings\')">Set Now →</button>' +
        '</div>'
      ) : '') +
      '<div class="kpi-grid">' +
        '<div class="kpi"><div class="kpi-label">Pickup Revenue</div><div class="kpi-val">' + inr(rev) + '</div></div>' +
        '<div class="kpi"><div class="kpi-label">Pending Orders</div><div class="kpi-val">' + pendingOrd.length + '</div></div>' +
        '<div class="kpi"><div class="kpi-label">Completed Sales</div><div class="kpi-val">' + completed.length + '</div></div>' +
        '<div class="kpi kpi-ok"><div class="kpi-label">Commission Due</div><div class="kpi-val">' + inr(dueComm) + '</div></div>' +
        '<div class="kpi"><div class="kpi-label">Total Users</div><div class="kpi-val">' + db.users.length + '</div></div>' +
        '<div class="kpi"><div class="kpi-label">Pending Requests</div><div class="kpi-val">' + pendingUsers + '</div></div>' +
      '</div>' +
      '<div class="card">' +
        '<h3 class="serif" style="font-size:21px;margin-bottom:8px;">Quick Admin Actions</h3>' +
        '<div class="row-wrap">' +
          '<button type="button" class="btn btn-primary btn-sm" onclick="DF.setTab(\'orders\')">Pickup Queue (' + pendingOrd.length + ')</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" onclick="DF.setTab(\'users\')">Create / Manage Users</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" onclick="DF.setTab(\'products\')">Manage Products</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" onclick="DF.setTab(\'commissions\')">Mark Collected</button>' +
        '</div>' +
      '</div>' +
      '<div class="card-cream small"><strong>Shop Location:</strong> ' + esc(db.settings.business_address) + '<br/><span class="muted">Edit anytime inside Shop tab (bottom-right).</span></div>';
  }

  function renderAdmOrders() {
    if (!db.orders.length) {
      return '<div class="card" style="text-align:center;padding:30px;"><h2 class="serif" style="font-size:24px;">No pickup orders yet</h2><p class="muted">Reserved orders appear here instantly with customer Name, Mobile &amp; Email.</p></div>';
    }
    return '<h2 class="serif" style="font-size:24px;margin-bottom:10px;">Pickup Orders &amp; Invoices</h2>' +
      db.orders.map(function (o) {
        var pill = o.status === "completed" ? "pill-ok" : o.status === "cancelled" ? "pill-bad" : "pill-warn";
        return '<div class="card">' +
          '<div class="row"><div><strong class="serif" style="font-size:19px;">' + esc(o.order_number) + '</strong> <span class="pill ' + pill + '">' + esc(o.status.replace(/_/g, " ")) + '</span></div><strong>' + inr(o.total) + '</strong></div>' +
          '<div class="small" style="margin:6px 0;"><strong>' + esc(o.customer_name) + '</strong> · ' + esc(o.customer_phone) + ' · ' + esc(o.customer_email) + '</div>' +
          '<div class="muted" style="margin-bottom:8px;">' + o.items.map(function (i) { return esc(i.name) + " × " + i.qty; }).join(", ") + (o.referral_code_used ? " · Ref: " + esc(o.referral_code_used) : "") + (o.commission_redeemed > 0 ? " · Credit Used: −" + inr(o.commission_redeemed) : "") + (o.notes ? " · Note: " + esc(o.notes) : "") + '</div>' +
          '<div class="row-wrap">' +
            (o.status !== "completed" && o.status !== "cancelled"
              ? '<button type="button" class="btn btn-primary btn-sm" onclick="DF.confirmSale(\'' + esc(o.id) + '\')">✓ Confirm Purchased &amp; Invoice</button>' +
                '<button type="button" class="btn btn-secondary btn-sm" onclick="DF.setOrderStatus(\'' + esc(o.id) + '\',\'ready_for_pickup\')">Ready</button>' +
                '<button type="button" class="btn btn-danger btn-sm" onclick="DF.setOrderStatus(\'' + esc(o.id) + '\',\'cancelled\')">Cancel</button>'
              : o.status === "completed"
              ? '<button type="button" class="btn btn-secondary btn-sm" onclick="DF.viewInvoice(\'' + esc(o.id) + '\')">🧾 View / Print Invoice</button>'
              : '') +
          '</div>' +
        '</div>';
      }).join("");
  }

  function renderAdmUsers() {
    return '<form onsubmit="return DF.createUser(event)" class="card">' +
        '<h3 class="serif" style="font-size:21px;margin-bottom:10px;">+ Create Customer or Admin ID</h3>' +
        '<div class="field"><input id="nu-name" class="input" required placeholder="Full Name *" /></div>' +
        '<div class="field"><input id="nu-email" class="input" type="email" required placeholder="Email *" /></div>' +
        '<div class="field"><input id="nu-phone" class="input" placeholder="Mobile Number" /></div>' +
        '<div class="field"><input id="nu-pass" class="input" type="password" minlength="6" required placeholder="Password (min 6 chars) *" /></div>' +
        '<div class="row" style="margin-bottom:10px;">' +
          '<select id="nu-role" class="input"><option value="customer">Customer</option><option value="admin">Admin</option></select>' +
          '<select id="nu-ctype" class="input"><option value="">Default Comm.</option><option value="percent">Custom %</option><option value="fixed">Fixed ₹/item</option></select>' +
          '<input id="nu-cval" class="input" type="number" step="0.5" placeholder="Rate" style="max-width:90px;" />' +
        '</div>' +
        '<button type="submit" class="btn btn-primary btn-block">Create Account Now</button>' +
      '</form>' +
      '<h3 class="serif" style="font-size:21px;margin:14px 0 8px;">All Accounts &amp; Approvals</h3>' +
      db.users.map(function (u) {
        var b = userBalances(u.id);
        var isAdminUser = u.role === "admin";
        return '<div class="card">' +
          '<div class="row"><div><strong class="serif" style="font-size:18px;">' + esc(u.name) + '</strong> <span class="pill pill-neutral">' + esc(u.role) + '</span> <span class="pill ' + (u.approval_status === "approved" ? "pill-ok" : u.approval_status === "pending" ? "pill-warn" : "pill-bad") + '">' + esc(u.approval_status) + '</span>' + (u.cash_requested ? ' <span class="pill pill-rose">Cash Req</span>' : '') + (u.pending_reset_hash ? ' <span class="pill pill-warn">Reset Req</span>' : '') + (isAdminUser ? ' <span class="pill pill-ok">Protected</span>' : '') + '</div></div>' +
          '<div class="muted" style="margin:4px 0 8px;">' + esc(u.email) + ' · ' + esc(u.phone || "No ph") + ' · Code: <strong>' + esc(u.referral_code) + '</strong><br/>Pending: ' + inr(b.pending) + ' · <strong style="color:var(--forest);">Available: ' + inr(b.available) + '</strong> · Collected: ' + inr(b.collected) + '</div>' +
          '<div class="row-wrap">' +
            (u.pending_reset_hash
              ? '<button type="button" class="btn btn-primary btn-sm" onclick="DF.approvePasswordReset(\'' + esc(u.id) + '\')">✓ Approve PW Reset</button><button type="button" class="btn btn-danger btn-sm" onclick="DF.rejectPasswordReset(\'' + esc(u.id) + '\')">Reject Reset</button>'
              : '') +
            (u.approval_status === "pending"
              ? '<button type="button" class="btn btn-primary btn-sm" onclick="DF.approveUser(\'' + esc(u.id) + '\',\'approved\')">Approve</button><button type="button" class="btn btn-danger btn-sm" onclick="DF.approveUser(\'' + esc(u.id) + '\',\'rejected\')">Reject</button>'
              : u.email !== "avilashku2234s@gmail.com"
              ? '<button type="button" class="btn btn-secondary btn-sm" onclick="DF.toggleUser(\'' + esc(u.id) + '\')">' + (u.is_active ? "Disable" : "Enable") + '</button>'
              : '') +
            '<button type="button" class="btn btn-secondary btn-sm" onclick="DF.editUserRate(\'' + esc(u.id) + '\')">Set Comm. Rate</button>' +
            (!isAdminUser ? '<button type="button" class="btn btn-secondary btn-sm" onclick="DF.openAdminResetUserPw(\'' + esc(u.id) + '\')">Reset PW</button>' : '') +
            (b.available > 0 ? '<button type="button" class="btn btn-primary btn-sm" onclick="DF.markCollected(\'' + esc(u.id) + '\')">Mark Collected → ₹0</button>' : '') +
            (!isAdminUser ? '<button type="button" class="btn btn-danger btn-sm" onclick="DF.confirmDeleteUser(\'' + esc(u.id) + '\')">🗑 Delete</button>' : '') +
          '</div>' +
        '</div>';
      }).join("");
  }

  function renderAdmCommissions() {
    var customers = db.users.filter(function (u) {
      var b = userBalances(u.id);
      return u.role === "customer" || b.available > 0 || b.pending > 0 || b.collected > 0;
    });
    return '<h2 class="serif" style="font-size:24px;margin-bottom:10px;">Commissions &amp; Cash Collection</h2>' +
      (customers.length ? customers.map(function (u) {
        var b = userBalances(u.id);
        var rate = resolveRateForUser(u);
        return '<div class="card">' +
          '<div class="row"><div><strong>' + esc(u.name) + '</strong><div class="muted">' + esc(u.referral_code) + ' · Rate: ' + (rate.type === "percent" ? rate.value + "%" : "₹" + rate.value) + '</div></div>' +
            (u.cash_requested ? '<span class="pill pill-rose">Cash Requested</span>' : '') + '</div>' +
          '<div class="row small" style="margin:8px 0;"><span>Pending: <strong>' + inr(b.pending) + '</strong></span><span>Available: <strong style="color:var(--forest);">' + inr(b.available) + '</strong></span><span>Collected: <strong>' + inr(b.collected) + '</strong></span></div>' +
          (b.available > 0
            ? '<button type="button" class="btn btn-primary btn-block btn-sm" onclick="DF.markCollected(\'' + esc(u.id) + '\')">✓ Mark Collected (' + inr(b.available) + ' → ₹0)</button>'
            : '<div class="muted">₹0 balance due</div>') +
        '</div>';
      }).join("") : '<div class="card muted">No customer commissions yet.</div>') +
      '<button type="button" class="btn btn-secondary btn-block" style="margin-top:10px;" onclick="DF.setTab(\'products\')">Manage Product Catalog →</button>';
  }

  function presetOptionsHtml(selectedPath) {
    return PRESET_IMAGES.map(function (im) {
      return '<option value="' + esc(im.path) + '" ' + (im.path === selectedPath ? "selected" : "") + '>' + esc(im.label) + '</option>';
    }).join("");
  }

  function renderAdmProducts() {
    var d = ui.newProdDraft;
    var previewSrc = ui.newProdImage || ui.newProdPreset || "images/bouquet-rose-tulip.jpg";
    var selectedCat = d.cat || (db.categories[0] ? db.categories[0].id : "");

    return '<div class="card">' +
        '<h3 class="serif" style="font-size:21px;margin-bottom:8px;">Manage Categories (' + db.categories.length + ')</h3>' +
        '<form onsubmit="return DF.addCategory(event)" class="row" style="margin-bottom:10px;">' +
          '<input id="nc-name" class="input" required placeholder="New category (e.g. Wedding Hampers)" />' +
          '<button type="submit" class="btn btn-primary btn-sm" style="white-space:nowrap;">+ Add</button>' +
        '</form>' +
        '<div class="row-wrap" style="gap:6px;">' +
          db.categories.map(function (c) {
            var count = db.products.filter(function (p) { return p.cat === c.id; }).length;
            return '<div style="display:inline-flex;align-items:center;gap:6px;background:var(--cream);border:1px solid var(--line);border-radius:999px;padding:5px 10px;font-size:12px;">' +
              '<span><strong>' + esc(c.name) + '</strong> <span class="muted">(' + count + ')</span></span>' +
              '<button type="button" aria-label="Delete ' + esc(c.name) + '" style="border:0;background:none;color:var(--danger);font-weight:700;font-size:14px;padding:0 2px;cursor:pointer;" onclick="DF.deleteCategory(\'' + esc(c.id) + '\')">×</button>' +
            '</div>';
          }).join("") +
        '</div>' +
      '</div>' +
      '<form onsubmit="return DF.addProduct(event)" class="card">' +
        '<h3 class="serif" style="font-size:21px;margin-bottom:10px;">+ Add New Handmade Product</h3>' +
        '<div class="row" style="align-items:flex-start;margin-bottom:10px;gap:12px;">' +
          '<img id="np-img-preview" src="' + esc(previewSrc) + '" alt="Product preview" style="width:74px;height:90px;border-radius:12px;object-fit:cover;border:1px solid var(--line);flex-shrink:0;" />' +
          '<div style="flex:1;min-width:0;">' +
            '<label class="btn btn-secondary btn-sm btn-block" style="cursor:pointer;margin-bottom:6px;display:flex;justify-content:center;">📷 Upload Photo from Phone' +
              '<input id="np-img-file" type="file" accept="image/*" style="display:none;" onchange="DF.handleProductImage(this, \'new\')" />' +
            '</label>' +
            (ui.newProdImage
              ? '<button type="button" class="btn btn-danger btn-sm btn-block" style="margin-bottom:6px;" onclick="DF.clearProductImage(\'new\')">Remove Uploaded Photo</button>'
              : '<select id="np-img-preset" class="input" style="font-size:12px;padding:7px 9px;" onchange="DF.setProdPreset(\'new\', this.value)">' + presetOptionsHtml(ui.newProdPreset) + '</select>') +
            '<div class="muted" style="font-size:10px;margin-top:4px;">' + (ui.newProdImage ? "Custom phone photo ready (auto-compressed ✓)" : "Upload your own photo or pick a studio preset") + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="field"><label>Product Name *</label><input id="np-name" class="input" required placeholder="e.g. Velvet Sunflower Bouquet" value="' + esc(d.name) + '" oninput="DF.syncProdDraft()" /></div>' +
        '<div class="row" style="margin-bottom:10px;">' +
          '<div style="flex:1;"><label style="display:block;font-size:11px;font-weight:600;color:var(--muted);margin-bottom:4px;">Price ₹ *</label><input id="np-price" class="input" type="number" min="1" required placeholder="799" value="' + esc(d.price) + '" oninput="DF.syncProdDraft()" /></div>' +
          '<div style="flex:1;"><label style="display:block;font-size:11px;font-weight:600;color:var(--muted);margin-bottom:4px;">SKU *</label><input id="np-sku" class="input" required placeholder="DF-NEW-001" value="' + esc(d.sku) + '" oninput="DF.syncProdDraft()" /></div>' +
        '</div>' +
        '<div class="row" style="margin-bottom:10px;">' +
          '<div style="flex:1.4;"><label style="display:block;font-size:11px;font-weight:600;color:var(--muted);margin-bottom:4px;">Category *</label><select id="np-cat" class="input" onchange="DF.syncProdDraft()">' + db.categories.map(function (c) { return '<option value="' + esc(c.id) + '" ' + (c.id === selectedCat ? "selected" : "") + '>' + esc(c.name) + '</option>'; }).join("") + '</select></div>' +
          '<div style="flex:0.6;"><label style="display:block;font-size:11px;font-weight:600;color:var(--muted);margin-bottom:4px;">Stock</label><input id="np-stock" class="input" type="number" min="0" value="' + esc(d.stock) + '" oninput="DF.syncProdDraft()" /></div>' +
        '</div>' +
        '<div class="field"><label>Short Description</label><input id="np-desc" class="input" placeholder="Handmade pipe cleaner creation details..." value="' + esc(d.desc) + '" oninput="DF.syncProdDraft()" /></div>' +
        '<label class="row" style="justify-content:flex-start;gap:8px;margin-bottom:10px;font-size:12px;cursor:pointer;">' +
          '<input id="np-mto" type="checkbox" ' + (d.mto ? "checked" : "") + ' onchange="DF.syncProdDraft()" style="width:16px;height:16px;accent-color:var(--forest);" />' +
          '<span>Made to Order</span>' +
          '<input id="np-lead" class="input" type="number" min="1" value="' + esc(d.lead) + '" oninput="DF.syncProdDraft()" style="max-width:64px;padding:4px 8px;margin-left:auto;" /> <span class="muted" style="font-size:11px;">days</span>' +
        '</label>' +
        '<button type="submit" class="btn btn-primary btn-block">Add Product to Catalog</button>' +
      '</form>' +
      '<h3 class="serif" style="font-size:21px;margin:14px 0 8px;">All Products (' + db.products.length + ')</h3>' +
      db.products.map(function (p) {
        return '<div class="card row">' +
          '<img src="' + esc(p.image) + '" style="width:52px;height:66px;border-radius:10px;object-fit:cover;flex-shrink:0;" />' +
          '<div style="flex:1;min-width:0;">' +
            '<strong class="serif" style="font-size:16px;display:block;">' + esc(p.name) + '</strong>' +
            '<div class="muted">' + inr(p.price) + ' · ' + esc(p.sku) + ' · ' + esc(catName(p.cat)) + '</div>' +
            '<div class="muted" style="font-size:10px;">Stock: ' + esc(p.stock) + (p.mto ? ' · Made to Order (' + p.lead + 'd)' : ' · Ready') + '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:5px;flex-shrink:0;">' +
            '<button type="button" class="btn btn-secondary btn-sm" style="min-height:28px;padding:4px 10px;font-size:11px;" onclick="DF.openEditProduct(\'' + esc(p.id) + '\')">Edit</button>' +
            '<button type="button" class="btn btn-danger btn-sm" style="min-height:28px;padding:4px 10px;font-size:11px;" onclick="DF.deleteProduct(\'' + esc(p.id) + '\')">Del</button>' +
          '</div>' +
        '</div>';
      }).join("");
  }

  function renderAdmSettings() {
    var s = db.settings;
    var me = getUser();
    return '<form onsubmit="return DF.saveSettings(event)" class="card">' +
        '<h2 class="serif" style="font-size:24px;margin-bottom:10px;">Shop Location &amp; Settings</h2>' +
        '<div class="field"><label>Shop Name</label><input id="st-sname" class="input" value="' + esc(s.shop_name) + '" /></div>' +
        '<div class="field"><label>Full Shop Address</label><textarea id="st-addr" class="input" rows="2">' + esc(s.business_address) + '</textarea></div>' +
        '<div class="field"><label>Landmark (Optional)</label><input id="st-land" class="input" value="' + esc(s.shop_landmark) + '" placeholder="e.g. Near City Park Gate" /></div>' +
        '<div class="field"><label>Google Maps Link</label><input id="st-maps" class="input" value="' + esc(s.shop_maps_url) + '" placeholder="https://maps.google.com/..." /></div>' +
        '<div class="field"><label>WhatsApp / Phone Number (Optional)</label><input id="st-wa" class="input" value="' + esc(s.whatsapp_number) + '" placeholder="e.g. 919876543210" /></div>' +
        '<div class="field"><label>Opening Hours</label><input id="st-hrs" class="input" value="' + esc(s.support_hours) + '" /></div>' +
        '<div class="field"><label>Default Commission (%)</label><input id="st-comm" class="input" type="number" min="0" step="0.5" value="' + esc(s.default_commission_value) + '" /></div>' +
        '<div class="field"><label>GSTIN (Optional)</label><input id="st-gst" class="input" value="' + esc(s.gstin) + '" /></div>' +
        '<button type="submit" class="btn btn-primary btn-block">Save Shop Settings</button>' +
      '</form>' +
      '<div class="card">' +
        '<div class="row" style="margin-bottom:8px;"><h3 class="serif" style="font-size:21px;">Security &amp; Password</h3>' +
          '<span class="pill ' + (me && me.recovery_pin_hash ? "pill-ok" : "pill-warn") + '">' + (me && me.recovery_pin_hash ? "PIN Set ✓" : "No Recovery PIN") + '</span></div>' +
        '<button type="button" class="btn btn-secondary btn-block btn-sm" style="margin-bottom:10px;" onclick="DF.openChangePassword()">🔑 Change My Admin Password</button>' +
        '<form onsubmit="return DF.saveRecoveryPin(event)">' +
          '<p class="muted" style="margin:0 0 8px;font-size:11px;">Set a 4–8 digit <strong>Recovery PIN</strong> so you can reset your Admin password offline from <em>Forgot Password?</em>.</p>' +
          '<div class="field"><label>Current Admin Password *</label><input id="pin-cur-pw" class="input" type="password" required placeholder="Verify current password" /></div>' +
          '<div class="field"><label>' + (me && me.recovery_pin_hash ? "New" : "Set") + ' Recovery PIN (4–8 digits) *</label><input id="pin-new" class="input" type="password" inputmode="numeric" pattern="[0-9]{4,8}" required placeholder="e.g. 4829" /></div>' +
          '<button type="submit" class="btn btn-primary btn-block btn-sm">Save Recovery PIN</button>' +
        '</form>' +
      '</div>' +
      '<button type="button" class="btn btn-secondary btn-block" onclick="DF.setTab(\'products\')">Manage Products Catalog</button>';
  }

  function render() {
    var app = document.getElementById("app");
    if (!session) app.innerHTML = renderLogin();
    else if (session.role === "admin" && getUser() && getUser().role === "admin") app.innerHTML = renderAdminShell();
    else app.innerHTML = renderCustomerShell();
    renderModal();
  }

  // ==================== ACTIONS ====================
  window.DF = {
    closeModal: closeModal,
    setLoginRole: function (r) { ui.loginRole = r; ui.adminAuthMode = "login"; ui.customerAuthMode = "login"; ui.loginError = ""; ui.loginOk = ""; render(); },
    setAdmMode: function (m) { ui.adminAuthMode = m; ui.loginError = ""; ui.loginOk = ""; render(); },
    setCusMode: function (m) { ui.customerAuthMode = m; ui.loginError = ""; ui.loginOk = ""; render(); },
    setTab: function (t) { ui.tab = t; window.scrollTo(0, 0); render(); },
    setSearch: function (v) {
      ui.search = v;
      var box = document.getElementById("shop-results");
      if (box) box.innerHTML = shopResultsHtml();
      else render();
    },
    setCat: function (c) { ui.catFilter = c; render(); },
    setRefInput: function (v) { ui.referralInput = v.toUpperCase(); },
    syncDraft: function () {
      var n = document.getElementById("co-name");
      var p = document.getElementById("co-phone");
      var em = document.getElementById("co-email");
      var nt = document.getElementById("co-note");
      if (n) ui.checkoutDraft.name = n.value;
      if (p) ui.checkoutDraft.phone = p.value;
      if (em) ui.checkoutDraft.email = em.value;
      if (nt) ui.checkoutDraft.note = nt.value;
    },
    toggleWallet: function (checked) { this.syncDraft(); ui.useWallet = checked; render(); },

    guestShop: function () {
      setSession({ userId: null, role: "customer", isGuest: true });
      ui.tab = "home";
      render();
    },

    doLogin: function (e, role) {
      e.preventDefault();
      var email = document.getElementById(role === "admin" ? "adm-email" : "cus-email").value.trim().toLowerCase();
      var pass = document.getElementById(role === "admin" ? "adm-pass" : "cus-pass").value;
      var u = db.users.find(function (x) { return x.email.toLowerCase() === email; });
      if (!u) { ui.loginError = "Account not found. Contact Admin."; render(); return false; }
      if (u.approval_status === "pending") { ui.loginError = "Your account request is waiting for Admin approval."; render(); return false; }
      if (u.approval_status === "rejected" || !u.is_active) { ui.loginError = "This account is rejected or disabled by Admin."; render(); return false; }
      if (role === "admin" && u.role !== "admin") { ui.loginError = "This email is not an Admin account."; render(); return false; }
      if (u.password_hash !== hashPw(pass)) { ui.loginError = "Incorrect password."; render(); return false; }
      ui.loginError = "";
      setSession({ userId: u.id, role: u.role, isGuest: false });
      ui.tab = u.role === "admin" ? "overview" : "home";
      toast("Welcome, " + u.name + "!");
      render();
      return false;
    },

    resetAdminWithPin: function (e) {
      e.preventDefault();
      var email = document.getElementById("ar-email").value.trim().toLowerCase();
      var pin = document.getElementById("ar-pin").value.trim();
      var nw = document.getElementById("ar-new").value;
      var cf = document.getElementById("ar-conf").value;
      var u = db.users.find(function (x) { return x.email.toLowerCase() === email && x.role === "admin"; });
      if (!u || !u.is_active) { ui.loginError = "Admin account not found or disabled."; render(); return false; }
      if (!u.recovery_pin_hash) {
        ui.loginError = "No Recovery PIN set yet for this Admin. Log in and set a Recovery PIN inside Shop → Security.";
        render(); return false;
      }
      if (u.recovery_pin_hash !== hashPw("PIN:" + pin)) {
        ui.loginError = "Incorrect Recovery PIN."; render(); return false;
      }
      if (nw.length < 8) { ui.loginError = "New password must be at least 8 characters."; render(); return false; }
      if (nw !== cf) { ui.loginError = "New password and Confirm password do not match."; render(); return false; }
      u.password_hash = hashPw(nw);
      saveDB(db);
      ui.loginError = "";
      ui.loginOk = "Admin password reset successfully! Log in with your new password.";
      ui.adminAuthMode = "login";
      render();
      return false;
    },

    requestPasswordReset: function (e) {
      e.preventDefault();
      var email = document.getElementById("fp-email").value.trim().toLowerCase();
      var phone = document.getElementById("fp-phone").value.trim();
      var nw = document.getElementById("fp-new").value;
      var cf = document.getElementById("fp-conf").value;
      var u = db.users.find(function (x) { return x.email.toLowerCase() === email && x.role === "customer"; });
      if (!u) { ui.loginError = "Customer account not found with that email."; render(); return false; }
      if (u.phone && u.phone.replace(/\D/g, "").slice(-10) !== phone.replace(/\D/g, "").slice(-10)) {
        ui.loginError = "Registered mobile number does not match this account."; render(); return false;
      }
      if (nw.length < 8) { ui.loginError = "New password must be at least 8 characters."; render(); return false; }
      if (nw !== cf) { ui.loginError = "New password and Confirm password do not match."; render(); return false; }
      u.pending_reset_hash = hashPw(nw);
      u.reset_requested_at = new Date().toISOString();
      saveDB(db);
      ui.loginError = "";
      ui.loginOk = "Password reset request sent to Admin! Log in after Admin approves it.";
      ui.customerAuthMode = "login";
      render();
      return false;
    },

    openChangePassword: function () {
      var u = getUser();
      if (!u) return;
      openModal(
        '<div class="row" style="margin-bottom:10px;"><h3 class="serif" style="font-size:22px;">Change Password</h3><button type="button" class="btn btn-secondary btn-sm" onclick="DF.closeModal()">Close</button></div>' +
        '<form onsubmit="return DF.changeMyPassword(event)">' +
          '<div class="field"><label>Current Password *</label><input id="cp-cur" class="input" type="password" required /></div>' +
          '<div class="field"><label>New Password (8+ chars) *</label><input id="cp-new" class="input" type="password" minlength="8" required /></div>' +
          '<div class="field"><label>Confirm New Password *</label><input id="cp-conf" class="input" type="password" minlength="8" required /></div>' +
          '<button type="submit" class="btn btn-primary btn-block">Update Password</button>' +
        '</form>'
      );
    },

    changeMyPassword: function (e) {
      e.preventDefault();
      var u = getUser();
      if (!u) return false;
      var cur = document.getElementById("cp-cur").value;
      var nw = document.getElementById("cp-new").value;
      var cf = document.getElementById("cp-conf").value;
      if (u.password_hash !== hashPw(cur)) { toast("Current password is incorrect.", true); return false; }
      if (nw.length < 8) { toast("New password must be at least 8 characters.", true); return false; }
      if (nw !== cf) { toast("Passwords do not match.", true); return false; }
      u.password_hash = hashPw(nw);
      saveDB(db);
      closeModal();
      toast("Password updated successfully!");
      return false;
    },

    saveRecoveryPin: function (e) {
      e.preventDefault();
      var u = getUser();
      if (!u || u.role !== "admin") return false;
      var curPw = document.getElementById("pin-cur-pw").value;
      var pin = document.getElementById("pin-new").value.trim();
      if (u.password_hash !== hashPw(curPw)) { toast("Current Admin password is incorrect.", true); return false; }
      if (!/^[0-9]{4,8}$/.test(pin)) { toast("Recovery PIN must be 4–8 digits.", true); return false; }
      u.recovery_pin_hash = hashPw("PIN:" + pin);
      saveDB(db);
      toast("Recovery PIN saved securely!");
      render();
      return false;
    },

    requestAccount: function (e) {
      e.preventDefault();
      var name = document.getElementById("rq-name").value.trim();
      var email = document.getElementById("rq-email").value.trim().toLowerCase();
      var phone = document.getElementById("rq-phone").value.trim();
      var pass = document.getElementById("rq-pass").value;
      if (db.users.some(function (u) { return u.email.toLowerCase() === email; })) {
        ui.loginError = "Email already exists."; render(); return false;
      }
      db.users.unshift({
        id: uid("usr"), name: name, email: email, phone: phone, role: "customer",
        approval_status: "pending", is_active: false, password_hash: hashPw(pass),
        recovery_pin_hash: "", pending_reset_hash: "", reset_requested_at: null,
        referral_code: genRefCode(db), custom_commission_type: "", custom_commission_value: null,
        cash_requested: false, created_at: new Date().toISOString()
      });
      saveDB(db);
      ui.loginError = "";
      ui.loginOk = "Request sent! Log in once Admin approves your ID.";
      ui.customerAuthMode = "login";
      render();
      return false;
    },

    logout: function () {
      setSession(null);
      ui.loginError = "";
      ui.loginOk = "";
      ui.adminAuthMode = "login";
      ui.customerAuthMode = "login";
      ui.checkoutDraft = { name: "", phone: "", email: "", note: "" };
      ui.couponCode = "";
      ui.referralInput = "";
      ui.useWallet = false;
      render();
    },

    openProduct: function (id) {
      var p = db.products.find(function (x) { return x.id === id; });
      if (!p) return;
      openModal(
        '<div class="row" style="margin-bottom:10px;"><span class="pill pill-neutral">' + esc(catName(p.cat)) + '</span><button type="button" class="btn btn-secondary btn-sm" onclick="DF.closeModal()">Close</button></div>' +
        '<img src="' + esc(p.image) + '" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px;margin-bottom:12px;" />' +
        '<h2 class="serif" style="font-size:25px;">' + esc(p.name) + '</h2>' +
        '<div style="font-size:18px;font-weight:700;color:var(--forest);margin:6px 0;">' + inr(p.price) + ' <span class="muted" style="font-weight:400;">· ' + (p.mto ? "Made to Order (" + p.lead + " days)" : "Ready to Pickup") + '</span></div>' +
        '<p class="muted" style="margin:0 0 12px;">' + esc(p.desc) + '</p>' +
        '<div class="field"><label>Personalization / Gift Card Note</label><input id="pd-note" class="input" placeholder="Optional ribbon shade or card note" /></div>' +
        '<button type="button" class="btn btn-primary btn-block" onclick="DF.addToCart(\'' + esc(p.id) + '\', document.getElementById(\'pd-note\').value);DF.closeModal();">Add to Pickup Bag</button>'
      );
    },

    addToCart: function (productId, note) {
      var existing = db.cart.find(function (c) { return c.productId === productId && (c.note || "") === (note || ""); });
      if (existing) existing.qty += 1;
      else db.cart.push({ id: uid("ci"), productId: productId, qty: 1, note: note || "" });
      saveDB(db);
      toast("Added to your pickup bag.");
      render();
    },

    cartQty: function (id, delta) {
      this.syncDraft();
      var idx = db.cart.findIndex(function (c) { return c.id === id; });
      if (idx < 0) return;
      db.cart[idx].qty += delta;
      if (db.cart[idx].qty <= 0) db.cart.splice(idx, 1);
      saveDB(db);
      render();
    },

    applyCoupon: function () {
      this.syncDraft();
      ui.couponCode = document.getElementById("co-cpn").value.trim().toUpperCase();
      var t = calcCartTotals(getUser());
      toast(t.appliedCoupon ? "Coupon applied!" : "Invalid or min-order not met.", !t.appliedCoupon);
      render();
    },

    placeOrder: function (e) {
      e.preventDefault();
      var user = getUser();
      var name = document.getElementById("co-name").value.trim();
      var phone = document.getElementById("co-phone").value.trim();
      var email = document.getElementById("co-email").value.trim().toLowerCase();
      var note = document.getElementById("co-note").value.trim();
      var refCode = document.getElementById("co-ref").value.trim().toUpperCase();
      var t = calcCartTotals(user);

      var referrer = null;
      if (refCode) {
        referrer = db.users.find(function (u) { return u.referral_code === refCode && u.is_active; });
        if (!referrer) { toast("Referral code not found.", true); return false; }
        if (user && referrer.id === user.id) { toast("Cannot use your own referral code.", true); return false; }
      }

      var orderId = uid("ord");
      var orderNum = "DF-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      var items = db.cart.map(function (ci) {
        var p = db.products.find(function (x) { return x.id === ci.productId; });
        return { productId: p.id, name: p.name, price: p.price, qty: ci.qty, lineSubtotal: round2(p.price * ci.qty) };
      });

      // Deduct redeemed commission credit atomically
      if (t.walletUsed > 0 && user) {
        var rem = t.walletUsed;
        db.commissions.forEach(function (c) {
          if (rem <= 0 || c.referrer_user_id !== user.id || c.status !== "approved") return;
          var amt = Number(c.commission_amount);
          if (amt <= rem + 0.001) {
            c.status = "paid"; c.settlement_type = "order_credit"; c.redeemed_order_id = orderId;
            rem = round2(Math.max(0, rem - amt));
          } else {
            var left = round2(amt - rem);
            c.commission_amount = rem; c.status = "paid"; c.settlement_type = "order_credit"; c.redeemed_order_id = orderId;
            db.commissions.push({
              id: uid("rcom"), order_id: c.order_id, order_number: c.order_number,
              referrer_user_id: user.id, product_name: c.product_name,
              commission_amount: left, status: "approved", settlement_type: "", created_at: new Date().toISOString()
            });
            rem = 0;
          }
        });
      }

      db.orders.unshift({
        id: orderId, order_number: orderNum, invoice_number: "", user_id: user ? user.id : null,
        customer_name: name, customer_phone: phone, customer_email: email, notes: note,
        items: items, subtotal: t.subtotal, discount: t.discount, commission_redeemed: t.walletUsed,
        tax: t.tax, total: t.total, status: "reserved", referrer_user_id: referrer ? referrer.id : null,
        referral_code_used: referrer ? referrer.referral_code : "", created_at: new Date().toISOString(),
        pickup_confirmed_at: null
      });

      if (referrer) {
        var rate = resolveRateForUser(referrer);
        var netBase = Math.max(0, t.subtotal - t.discount);
        var totalQty = items.reduce(function (s, i) { return s + i.qty; }, 0);
        var commAmt = rate.type === "fixed" ? round2(rate.value * totalQty) : round2(netBase * rate.value / 100);
        if (commAmt > 0) {
          db.commissions.unshift({
            id: uid("rcom"), order_id: orderId, order_number: orderNum,
            referrer_user_id: referrer.id, product_name: items.map(function (i) { return i.name; }).join(", "),
            commission_amount: commAmt, status: "pending", settlement_type: "", created_at: new Date().toISOString()
          });
        }
      }

      db.cart = [];
      ui.couponCode = "";
      ui.referralInput = "";
      ui.useWallet = false;
      ui.checkoutDraft = { name: "", phone: "", email: "", note: "" };
      ui.lastOrderId = orderId;
      saveDB(db);
      ui.tab = "orders";
      toast("Order " + orderNum + " confirmed for shop pickup!");
      render();
      return false;
    },

    viewInvoice: function (orderId) {
      var o = db.orders.find(function (x) { return x.id === orderId; });
      if (!o) return;
      openModal('<div class="row no-print" style="margin-bottom:8px;"><strong>Official Invoice</strong><button type="button" class="btn btn-secondary btn-sm" onclick="DF.closeModal()">Close</button></div>' + renderInvoiceHtml(o));
    },

    print: function () {
      if (window.AndroidBridge && window.AndroidBridge.printPage) window.AndroidBridge.printPage();
      else window.print();
    },

    copyText: function (txt) {
      function fallback() {
        try {
          var ta = document.createElement("textarea");
          ta.value = txt;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          toast("Copied: " + txt);
        } catch (e) {
          toast("Code: " + txt);
        }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { toast("Copied: " + txt); }, fallback);
      } else fallback();
    },

    requestCash: function () {
      var u = getUser();
      if (!u) return;
      u.cash_requested = true;
      saveDB(db);
      toast("Shop cash collection requested! Visit counter.");
      render();
    },

    // ---- ADMIN ACTIONS ----
    confirmSale: function (orderId) {
      var o = db.orders.find(function (x) { return x.id === orderId; });
      if (!o) return;
      o.status = "completed";
      o.invoice_number = "INV-" + o.order_number.replace(/^DF-/, "");
      o.pickup_confirmed_at = new Date().toISOString();
      db.commissions.forEach(function (c) {
        if (c.order_id === orderId && c.status === "pending") c.status = "approved";
      });
      saveDB(db);
      toast("Sale confirmed! Invoice " + o.invoice_number + " issued & commission unlocked.");
      render();
    },

    setOrderStatus: function (orderId, st) {
      var o = db.orders.find(function (x) { return x.id === orderId; });
      if (!o) return;
      o.status = st;
      if (st === "cancelled") {
        db.commissions.forEach(function (c) {
          if (c.order_id === orderId && c.status !== "paid") c.status = "reversed";
        });
      }
      saveDB(db);
      toast("Order updated to " + st.replace(/_/g, " "));
      render();
    },

    createUser: function (e) {
      e.preventDefault();
      var email = document.getElementById("nu-email").value.trim().toLowerCase();
      if (db.users.some(function (u) { return u.email.toLowerCase() === email; })) {
        toast("Email already exists.", true); return false;
      }
      var ct = document.getElementById("nu-ctype").value;
      var cv = document.getElementById("nu-cval").value;
      var code = genRefCode(db);
      db.users.unshift({
        id: uid("usr"), name: document.getElementById("nu-name").value.trim(),
        email: email, phone: document.getElementById("nu-phone").value.trim(),
        role: document.getElementById("nu-role").value, approval_status: "approved",
        is_active: true, password_hash: hashPw(document.getElementById("nu-pass").value),
        recovery_pin_hash: "", pending_reset_hash: "", reset_requested_at: null,
        referral_code: code, custom_commission_type: ct,
        custom_commission_value: cv !== "" ? Number(cv) : null,
        cash_requested: false, created_at: new Date().toISOString()
      });
      saveDB(db);
      toast("Account created! Code: " + code);
      render();
      return false;
    },

    approveUser: function (userId, status) {
      var u = db.users.find(function (x) { return x.id === userId; });
      if (!u) return;
      u.approval_status = status;
      u.is_active = status === "approved";
      saveDB(db);
      toast("Account " + status + ".");
      render();
    },

    approvePasswordReset: function (userId) {
      var u = db.users.find(function (x) { return x.id === userId && x.role === "customer"; });
      if (!u || !u.pending_reset_hash) return;
      u.password_hash = u.pending_reset_hash;
      u.pending_reset_hash = "";
      u.reset_requested_at = null;
      saveDB(db);
      toast("Password reset approved for " + u.name + "!");
      render();
    },

    rejectPasswordReset: function (userId) {
      var u = db.users.find(function (x) { return x.id === userId && x.role === "customer"; });
      if (!u) return;
      u.pending_reset_hash = "";
      u.reset_requested_at = null;
      saveDB(db);
      toast("Password reset request rejected.");
      render();
    },

    openAdminResetUserPw: function (userId) {
      var u = db.users.find(function (x) { return x.id === userId; });
      if (!u || u.role !== "customer") { toast("Only customer passwords can be reset here.", true); return; }
      openModal(
        '<div class="row" style="margin-bottom:10px;"><h3 class="serif" style="font-size:21px;">Reset Customer Password</h3><button type="button" class="btn btn-secondary btn-sm" onclick="DF.closeModal()">Close</button></div>' +
        '<p class="muted" style="margin:0 0 10px;">Set a new password for <strong>' + esc(u.name) + '</strong> (' + esc(u.email) + '):</p>' +
        '<form onsubmit="return DF.adminResetUserPw(event, \'' + esc(u.id) + '\')">' +
          '<div class="field"><label>New Password (8+ chars) *</label><input id="arp-new" class="input" type="password" minlength="8" required /></div>' +
          '<div class="field"><label>Confirm Password *</label><input id="arp-conf" class="input" type="password" minlength="8" required /></div>' +
          '<button type="submit" class="btn btn-primary btn-block">Save New Password</button>' +
        '</form>'
      );
    },

    adminResetUserPw: function (e, userId) {
      e.preventDefault();
      var u = db.users.find(function (x) { return x.id === userId; });
      if (!u || u.role !== "customer") { toast("Admin passwords cannot be reset from Users list.", true); return false; }
      var nw = document.getElementById("arp-new").value;
      var cf = document.getElementById("arp-conf").value;
      if (nw.length < 8) { toast("Password must be at least 8 characters.", true); return false; }
      if (nw !== cf) { toast("Passwords do not match.", true); return false; }
      u.password_hash = hashPw(nw);
      u.pending_reset_hash = "";
      u.reset_requested_at = null;
      saveDB(db);
      closeModal();
      toast("Password updated for " + u.name + "!");
      render();
      return false;
    },

    confirmDeleteUser: function (userId) {
      var u = db.users.find(function (x) { return x.id === userId; });
      if (!u) return;
      if (u.role !== "customer") { toast("Admin accounts cannot be deleted.", true); return; }
      var b = userBalances(u.id);
      openModal(
        '<h3 class="serif" style="font-size:22px;color:var(--danger);margin-bottom:8px;">Permanently Delete Customer?</h3>' +
        '<p class="small" style="margin:0 0 10px;">You are about to permanently delete <strong>' + esc(u.name) + '</strong> (' + esc(u.email) + ').</p>' +
        '<div class="card" style="background:var(--danger-bg);border-color:#E8BDB7;font-size:12px;color:var(--danger);margin-bottom:14px;">' +
          '• This removes the customer account, login access, referral code &amp; commission records (Available: ' + inr(b.available) + ', Pending: ' + inr(b.pending) + ').<br/>' +
          '• Past completed shop orders &amp; invoices remain saved for shop revenue records.<br/>' +
          '• <strong>This cannot be undone.</strong>' +
        '</div>' +
        '<div class="row">' +
          '<button type="button" class="btn btn-secondary" style="flex:1;" onclick="DF.closeModal()">Cancel</button>' +
          '<button type="button" class="btn btn-danger" style="flex:1;" onclick="DF.deleteUser(\'' + esc(u.id) + '\')">Yes, Delete</button>' +
        '</div>'
      );
    },

    deleteUser: function (userId) {
      var u = db.users.find(function (x) { return x.id === userId; });
      if (!u) { closeModal(); return; }
      // Strict security guard: Admin accounts can NEVER be permanently deleted
      if (u.role !== "customer") {
        closeModal();
        toast("Admin accounts are protected and cannot be deleted.", true);
        return;
      }
      db.users = db.users.filter(function (x) { return x.id !== userId; });
      db.commissions = db.commissions.filter(function (c) { return c.referrer_user_id !== userId; });
      db.orders.forEach(function (o) {
        if (o.user_id === userId) o.user_id = null;
        if (o.referrer_user_id === userId) o.referrer_user_id = null;
      });
      saveDB(db);
      closeModal();
      toast("Customer " + u.name + " permanently deleted.");
      render();
    },

    toggleUser: function (userId) {
      var u = db.users.find(function (x) { return x.id === userId; });
      if (!u) return;
      if (u.email === "avilashku2234s@gmail.com") { toast("Root admin cannot be disabled.", true); return; }
      u.is_active = !u.is_active;
      saveDB(db);
      toast(u.is_active ? "Account activated." : "Account disabled.");
      render();
    },

    editUserRate: function (userId) {
      var u = db.users.find(function (x) { return x.id === userId; });
      if (!u) return;
      openModal(
        '<h3 class="serif" style="font-size:22px;margin-bottom:10px;">Set Commission Rate: ' + esc(u.name) + '</h3>' +
        '<div class="field"><label>Type</label><select id="er-type" class="input"><option value="" ' + (!u.custom_commission_type ? "selected" : "") + '>Use Global Default (' + db.settings.default_commission_value + '%)</option><option value="percent" ' + (u.custom_commission_type === "percent" ? "selected" : "") + '>Custom Percent (%)</option><option value="fixed" ' + (u.custom_commission_type === "fixed" ? "selected" : "") + '>Fixed ₹ per item</option></select></div>' +
        '<div class="field"><label>Value</label><input id="er-val" class="input" type="number" step="0.5" value="' + esc(u.custom_commission_value == null ? "" : u.custom_commission_value) + '" /></div>' +
        '<button type="button" class="btn btn-primary btn-block" onclick="DF.saveUserRate(\'' + esc(u.id) + '\')">Save Rate</button>'
      );
    },

    saveUserRate: function (userId) {
      var u = db.users.find(function (x) { return x.id === userId; });
      if (!u) return;
      u.custom_commission_type = document.getElementById("er-type").value;
      var v = document.getElementById("er-val").value;
      u.custom_commission_value = v !== "" ? Number(v) : null;
      saveDB(db);
      closeModal();
      toast("Custom commission saved for " + u.name);
      render();
    },

    markCollected: function (userId) {
      var u = db.users.find(function (x) { return x.id === userId; });
      if (!u) return;
      var paidNow = 0;
      db.commissions.forEach(function (c) {
        if (c.referrer_user_id === userId && c.status === "approved") {
          c.status = "paid";
          c.settlement_type = "cash_collected";
          c.paid_at = new Date().toISOString();
          paidNow += Number(c.commission_amount);
        }
      });
      u.cash_requested = false;
      saveDB(db);
      toast("Marked " + inr(round2(paidNow)) + " collected — balance is now ₹0!");
      render();
    },

    addCategory: function (e) {
      e.preventDefault();
      var el = document.getElementById("nc-name");
      var name = el ? el.value.trim() : "";
      if (!name) return false;
      if (db.categories.some(function (c) { return c.name.toLowerCase() === name.toLowerCase(); })) {
        toast("Category already exists.", true);
        return false;
      }
      var id = uid("cat");
      db.categories.push({ id: id, name: name });
      ui.newProdDraft.cat = id;
      saveDB(db);
      toast('Category "' + name + '" added!');
      render();
      return false;
    },

    deleteCategory: function (catId) {
      var c = db.categories.find(function (x) { return x.id === catId; });
      if (!c) return;
      if (db.categories.length <= 1) {
        toast("At least one category is required.", true);
        return;
      }
      var count = db.products.filter(function (p) { return p.cat === catId; }).length;
      if (count > 0) {
        toast('Cannot delete "' + c.name + '" — move or delete ' + count + " product(s) first.", true);
        return;
      }
      db.categories = db.categories.filter(function (x) { return x.id !== catId; });
      if (ui.newProdDraft.cat === catId) ui.newProdDraft.cat = db.categories[0].id;
      if (ui.catFilter === catId) ui.catFilter = "all";
      saveDB(db);
      toast('Category "' + c.name + '" removed.');
      render();
    },

    syncProdDraft: function () {
      var n = document.getElementById("np-name");
      var pr = document.getElementById("np-price");
      var sk = document.getElementById("np-sku");
      var ct = document.getElementById("np-cat");
      var st = document.getElementById("np-stock");
      var ds = document.getElementById("np-desc");
      var mto = document.getElementById("np-mto");
      var ld = document.getElementById("np-lead");
      if (n) ui.newProdDraft.name = n.value;
      if (pr) ui.newProdDraft.price = pr.value;
      if (sk) ui.newProdDraft.sku = sk.value;
      if (ct) ui.newProdDraft.cat = ct.value;
      if (st) ui.newProdDraft.stock = st.value;
      if (ds) ui.newProdDraft.desc = ds.value;
      if (mto) ui.newProdDraft.mto = mto.checked;
      if (ld) ui.newProdDraft.lead = ld.value;
    },

    handleProductImage: function (inputEl, mode) {
      var file = inputEl && inputEl.files && inputEl.files[0];
      if (!file) return;
      if (mode === "new") this.syncProdDraft();
      compressImageFile(file, function (dataUrl) {
        if (mode === "edit") {
          ui.editProdImage = dataUrl;
          var ep = document.getElementById("ep-img-preview");
          if (ep) ep.src = dataUrl;
          var clr = document.getElementById("ep-img-clear");
          if (clr) clr.style.display = "flex";
          var pre = document.getElementById("ep-img-preset");
          if (pre) pre.style.display = "none";
          var hint = document.getElementById("ep-img-hint");
          if (hint) hint.textContent = "Custom phone photo ready (auto-compressed ✓)";
        } else {
          ui.newProdImage = dataUrl;
          render();
        }
        toast("Photo ready!");
      });
    },

    setProdPreset: function (mode, path) {
      if (mode === "edit") {
        ui.editProdPreset = path;
        ui.editProdImage = "";
        var ep = document.getElementById("ep-img-preview");
        if (ep) ep.src = path;
      } else {
        this.syncProdDraft();
        ui.newProdPreset = path;
        ui.newProdImage = "";
        var np = document.getElementById("np-img-preview");
        if (np) np.src = path;
      }
    },

    clearProductImage: function (mode) {
      if (mode === "edit") {
        ui.editProdImage = "";
        var fallback = ui.editProdPreset || "images/bouquet-rose-tulip.jpg";
        var ep = document.getElementById("ep-img-preview");
        if (ep) ep.src = fallback;
        var clr = document.getElementById("ep-img-clear");
        if (clr) clr.style.display = "none";
        var pre = document.getElementById("ep-img-preset");
        if (pre) pre.style.display = "block";
        var hint = document.getElementById("ep-img-hint");
        if (hint) hint.textContent = "Upload your own photo or pick a studio preset";
      } else {
        this.syncProdDraft();
        ui.newProdImage = "";
        render();
      }
    },

    addProduct: function (e) {
      e.preventDefault();
      var name = document.getElementById("np-name").value.trim();
      var price = Number(document.getElementById("np-price").value);
      var sku = document.getElementById("np-sku").value.trim().toUpperCase();
      var cat = document.getElementById("np-cat").value;
      var stock = Math.max(0, Number(document.getElementById("np-stock").value || 0));
      var desc = document.getElementById("np-desc").value.trim() || "Handmade pipe cleaner creation.";
      var mto = !!document.getElementById("np-mto").checked;
      var lead = Math.max(1, Number(document.getElementById("np-lead").value || 3));
      if (!name || price <= 0 || !sku) {
        toast("Please fill Product Name, valid Price, and SKU.", true);
        return false;
      }
      var newProd = {
        id: uid("prod"),
        name: name,
        price: price,
        sku: sku,
        cat: cat,
        desc: desc,
        image: ui.newProdImage || ui.newProdPreset || "images/bouquet-rose-tulip.jpg",
        stock: stock,
        mto: mto,
        lead: lead
      };
      db.products.unshift(newProd);
      if (!saveDB(db)) {
        db.products.shift();
        return false;
      }
      ui.newProdImage = "";
      ui.newProdPreset = "images/bouquet-rose-tulip.jpg";
      ui.newProdDraft = { name: "", price: "", sku: "", cat: cat, desc: "", stock: "10", mto: true, lead: "3" };
      toast("Product added!");
      render();
      return false;
    },

    openEditProduct: function (id) {
      var p = db.products.find(function (x) { return x.id === id; });
      if (!p) return;
      var isCustom = String(p.image || "").indexOf("data:image/") === 0;
      ui.editProdImage = isCustom ? p.image : "";
      ui.editProdPreset = isCustom ? "images/bouquet-rose-tulip.jpg" : (p.image || "images/bouquet-rose-tulip.jpg");
      openModal(
        '<div class="row" style="margin-bottom:10px;"><h3 class="serif" style="font-size:21px;">Edit Product</h3><button type="button" class="btn btn-secondary btn-sm" onclick="DF.closeModal()">Close</button></div>' +
        '<form onsubmit="return DF.saveEditProduct(event, \'' + esc(p.id) + '\')">' +
          '<div class="row" style="align-items:flex-start;margin-bottom:10px;gap:12px;">' +
            '<img id="ep-img-preview" src="' + esc(p.image) + '" style="width:74px;height:90px;border-radius:12px;object-fit:cover;border:1px solid var(--line);flex-shrink:0;" />' +
            '<div style="flex:1;min-width:0;">' +
              '<label class="btn btn-secondary btn-sm btn-block" style="cursor:pointer;margin-bottom:6px;display:flex;justify-content:center;">📷 Change Photo' +
                '<input type="file" accept="image/*" style="display:none;" onchange="DF.handleProductImage(this, \'edit\')" />' +
              '</label>' +
              '<button id="ep-img-clear" type="button" class="btn btn-danger btn-sm btn-block" style="margin-bottom:6px;display:' + (isCustom ? "flex" : "none") + ';justify-content:center;" onclick="DF.clearProductImage(\'edit\')">Use Preset Instead</button>' +
              '<select id="ep-img-preset" class="input" style="font-size:12px;padding:7px 9px;display:' + (isCustom ? "none" : "block") + ';" onchange="DF.setProdPreset(\'edit\', this.value)">' + presetOptionsHtml(ui.editProdPreset) + '</select>' +
              '<div id="ep-img-hint" class="muted" style="font-size:10px;margin-top:4px;">' + (isCustom ? "Custom phone photo ready ✓" : "Upload your own photo or pick a studio preset") + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="field"><label>Product Name *</label><input id="ep-name" class="input" required value="' + esc(p.name) + '" /></div>' +
          '<div class="row" style="margin-bottom:10px;">' +
            '<div style="flex:1;"><label style="display:block;font-size:11px;font-weight:600;color:var(--muted);margin-bottom:4px;">Price ₹ *</label><input id="ep-price" class="input" type="number" min="1" required value="' + esc(p.price) + '" /></div>' +
            '<div style="flex:1;"><label style="display:block;font-size:11px;font-weight:600;color:var(--muted);margin-bottom:4px;">SKU *</label><input id="ep-sku" class="input" required value="' + esc(p.sku) + '" /></div>' +
          '</div>' +
          '<div class="row" style="margin-bottom:10px;">' +
            '<div style="flex:1.4;"><label style="display:block;font-size:11px;font-weight:600;color:var(--muted);margin-bottom:4px;">Category *</label><select id="ep-cat" class="input">' + db.categories.map(function (c) { return '<option value="' + esc(c.id) + '" ' + (c.id === p.cat ? "selected" : "") + '>' + esc(c.name) + '</option>'; }).join("") + '</select></div>' +
            '<div style="flex:0.6;"><label style="display:block;font-size:11px;font-weight:600;color:var(--muted);margin-bottom:4px;">Stock</label><input id="ep-stock" class="input" type="number" min="0" value="' + esc(p.stock) + '" /></div>' +
          '</div>' +
          '<div class="field"><label>Description</label><input id="ep-desc" class="input" value="' + esc(p.desc) + '" /></div>' +
          '<label class="row" style="justify-content:flex-start;gap:8px;margin-bottom:12px;font-size:12px;cursor:pointer;">' +
            '<input id="ep-mto" type="checkbox" ' + (p.mto ? "checked" : "") + ' style="width:16px;height:16px;accent-color:var(--forest);" />' +
            '<span>Made to Order</span>' +
            '<input id="ep-lead" class="input" type="number" min="1" value="' + esc(p.lead || 3) + '" style="max-width:64px;padding:4px 8px;margin-left:auto;" /> <span class="muted" style="font-size:11px;">days</span>' +
          '</label>' +
          '<button type="submit" class="btn btn-primary btn-block">Save Changes</button>' +
        '</form>'
      );
    },

    saveEditProduct: function (e, id) {
      e.preventDefault();
      var p = db.products.find(function (x) { return x.id === id; });
      if (!p) { closeModal(); return false; }
      var prev = JSON.parse(JSON.stringify(p));
      p.name = document.getElementById("ep-name").value.trim();
      p.price = Number(document.getElementById("ep-price").value);
      p.sku = document.getElementById("ep-sku").value.trim().toUpperCase();
      p.cat = document.getElementById("ep-cat").value;
      p.stock = Math.max(0, Number(document.getElementById("ep-stock").value || 0));
      p.desc = document.getElementById("ep-desc").value.trim() || "Handmade pipe cleaner creation.";
      p.mto = !!document.getElementById("ep-mto").checked;
      p.lead = Math.max(1, Number(document.getElementById("ep-lead").value || 3));
      p.image = ui.editProdImage || ui.editProdPreset || p.image;
      if (!saveDB(db)) {
        Object.keys(prev).forEach(function (k) { p[k] = prev[k]; });
        return false;
      }
      ui.editProdImage = "";
      ui.editProdPreset = "";
      closeModal();
      toast("Product updated!");
      render();
      return false;
    },

    deleteProduct: function (id) {
      db.products = db.products.filter(function (p) { return p.id !== id; });
      db.cart = db.cart.filter(function (ci) { return ci.productId !== id; });
      saveDB(db);
      toast("Product removed.");
      render();
    },

    saveSettings: function (e) {
      e.preventDefault();
      db.settings.shop_name = document.getElementById("st-sname").value.trim();
      db.settings.business_address = document.getElementById("st-addr").value.trim();
      db.settings.shop_landmark = document.getElementById("st-land").value.trim();
      db.settings.shop_maps_url = document.getElementById("st-maps").value.trim();
      db.settings.whatsapp_number = document.getElementById("st-wa").value.trim();
      db.settings.support_hours = document.getElementById("st-hrs").value.trim();
      db.settings.default_commission_value = Math.max(0, Number(document.getElementById("st-comm").value || 10));
      db.settings.gstin = document.getElementById("st-gst").value.trim();
      saveDB(db);
      toast("Shop settings saved!");
      render();
      return false;
    }
  };

  window.__dfHandleBack = function () {
    if (ui.modalHtml) { closeModal(); return true; }
    if (session && ui.tab !== "home" && ui.tab !== "overview") {
      ui.tab = session.role === "admin" ? "overview" : "home";
      render();
      return true;
    }
    return false;
  };

  render();
})();
