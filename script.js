(() => {
  const products = window.PRODUCTS || [];
  const promos = window.PROMOS || {};

  const state = {
    cart: {},
    appliedPromo: null,
    promoStatus: "",
    promoDraft: "",
    orders: [],
    activeTab: "skates"
  };

  const elements = {
    catalogGrid: document.getElementById("catalog-grid"),
    cartList: document.getElementById("cart-list"),
    promoInput: document.getElementById("promo-input"),
    promoApply: document.getElementById("promo-apply"),
    summarySubtotal: document.getElementById("summary-subtotal"),
    summaryDiscount: document.getElementById("summary-discount"),
    summaryShipping: document.getElementById("summary-shipping"),
    summaryTotal: document.getElementById("summary-total"),
    checkoutBtn: document.getElementById("checkout-btn"),
    badge: document.getElementById("cart-badge"),
    ordersList: document.getElementById("orders-list"),
    overlay: document.getElementById("overlay")
  };

  const pages = {
    catalog: document.getElementById("page-catalog"),
    cart: document.getElementById("page-cart"),
    profile: document.getElementById("page-profile")
  };

  const profileData = {
    address: "Волоколамское шоссе 32к2"
  };

  function saveState() {
    localStorage.setItem("cart", JSON.stringify(state.cart));
    localStorage.setItem("appliedPromo", JSON.stringify(state.appliedPromo));
    localStorage.setItem("orders", JSON.stringify(state.orders));
  }

  function loadState() {
    const cartRaw = localStorage.getItem("cart");
    const promoRaw = localStorage.getItem("appliedPromo");
    const ordersRaw = localStorage.getItem("orders");

    if (cartRaw) {
      try {
        state.cart = JSON.parse(cartRaw) || {};
      } catch (err) {
        state.cart = {};
      }
    }

    if (promoRaw) {
      try {
        const parsed = JSON.parse(promoRaw);
        if (typeof parsed === "string") {
          const promo = parsed.trim().toUpperCase();
          if (promos[promo]) {
            state.appliedPromo = promo;
            state.promoStatus = "success";
            state.promoDraft = promo;
          }
        }
      } catch (err) {
        state.appliedPromo = null;
      }
    }

    if (ordersRaw) {
      try {
        state.orders = JSON.parse(ordersRaw) || [];
      } catch (err) {
        state.orders = [];
      }
    }
  }

  function initDemoOrders() {
    if (state.orders.length > 0) return;
    const now = new Date();
    const demo1 = {
      orderNumber: 1,
      items: [
        { id: "skate-2", qty: 1 },
        { id: "skate-5", qty: 1 }
      ],
      itemsCount: 2,
      total: 14900,
      createdAt: formatDate(new Date(now.getTime() - 6 * 86400000)),
      deliveryDate: formatDate(new Date(now.getTime() - 2 * 86400000)),
      address: profileData.address,
      status: "received"
    };
    const demo2 = {
      orderNumber: 2,
      items: [{ id: "skate-7", qty: 1 }],
      itemsCount: 1,
      total: 8600,
      createdAt: formatDate(new Date(now.getTime() - 3 * 86400000)),
      deliveryDate: formatDate(new Date(now.getTime() + 2 * 86400000)),
      address: profileData.address,
      status: "sent"
    };
    state.orders = [demo2, demo1];
    saveState();
  }

  function getProduct(id) {
    return products.find((product) => product.id === id);
  }

  function getItemsCount(cart = state.cart) {
    return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  }

  function calcSubtotal(cart = state.cart) {
    return Object.entries(cart).reduce((sum, [id, qty]) => {
      const product = getProduct(id);
      return product ? sum + product.price * qty : sum;
    }, 0);
  }

  function calcDiscount(subtotal) {
    if (!state.appliedPromo) return 0;
    const percent = promos[state.appliedPromo];
    if (!percent) return 0;
    return Math.round((subtotal * percent) / 100);
  }

  function calcShipping(itemsCount) {
    if (itemsCount === 0) return 0;
    return Math.min(itemsCount * 500, 1500);
  }

  function priceHtml(value, sizeClass = "rub--md") {
    return `<span class="price"><span class="price-value">${value}</span><img class="rub ${sizeClass}" src="img/рубль_большой.png" alt="руб"></span>`;
  }

  function setActiveTab(tab) {
    if (!pages.catalog) return;
    state.activeTab = tab;
    const visible = tab === "skates" ? "skates" : "empty";
    document.querySelectorAll(".tab-page").forEach((section) => {
      section.classList.toggle("active", section.dataset.tab === visible);
    });
    document.querySelectorAll(".nav-link[data-tab]").forEach((link) => {
      link.classList.toggle("active", link.dataset.tab === tab);
    });
  }

  function renderCatalog() {
    if (!pages.catalog || !elements.catalogGrid) return;
    elements.catalogGrid.innerHTML = products
      .filter((product) => product.category === "skates")
      .map((product) => {
        const qty = state.cart[product.id] || 0;
        return `
          <div class="product-card" data-id="${product.id}">
            <div class="card-image">
              <img src="${product.imgDefault}" data-default="${product.imgDefault}" data-hover="${product.imgHover}" alt="${product.title}" />
            </div>
            <div class="card-info">
              ${priceHtml(product.price, "rub--md")}
              <div class="product-title">${product.title}</div>
            </div>
            <div class="card-action">
              ${
                qty === 0
                  ? `<button class="btn add-btn" data-action="add"><img src="img/корзина.png" alt="">В корзину</button>`
                  : `<div class="qty-control" data-action="qty"><button data-action="dec">-</button><span class="qty-value">${qty}</span><button data-action="inc">+</button></div>`
              }
            </div>
          </div>
        `;
      })
      .join("");

    bindCardHover();
  }

  function bindCardHover() {
    const cards = document.querySelectorAll(".product-card");
    cards.forEach((card) => {
      const img = card.querySelector("img");
      if (!img) return;
      card.addEventListener("mouseenter", () => {
        img.src = img.dataset.hover || img.src;
      });
      card.addEventListener("mouseleave", () => {
        img.src = img.dataset.default || img.src;
      });
    });
  }

  function renderCart() {
    if (!pages.cart || !elements.cartList) return;
    const items = Object.entries(state.cart);
    if (items.length === 0) {
      elements.cartList.innerHTML = `<div class="empty-cart">В корзине пока пусто</div>`;
    } else {
      elements.cartList.innerHTML = items
        .map(([id, qty]) => {
          const product = getProduct(id);
          if (!product) return "";
          return `
            <div class="cart-item" data-id="${id}">
              <img class="thumb" src="${product.imgDefault}" alt="${product.title}" />
              <div class="cart-title">${product.title}</div>
              <div class="cart-actions">
                ${priceHtml(product.price, "rub--sm")}
                <div class="qty-control" data-action="qty">
                  <button data-action="dec">-</button>
                  <span class="qty-value">${qty}</span>
                  <button data-action="inc">+</button>
                </div>
                <button class="trash-btn" data-action="remove"><img src="img/мусорка.png" alt="Удалить" /></button>
              </div>
            </div>
          `;
        })
        .join("");
    }

    const itemsCount = getItemsCount();
    const subtotal = calcSubtotal();
    const discount = itemsCount === 0 ? 0 : calcDiscount(subtotal);
    const shipping = calcShipping(itemsCount);
    const total = subtotal - discount + shipping;

    if (elements.summarySubtotal) elements.summarySubtotal.innerHTML = priceHtml(subtotal, "rub--sm");
    if (elements.summaryDiscount) elements.summaryDiscount.innerHTML = `- ${priceHtml(discount, "rub--sm")}`;
    if (elements.summaryShipping) elements.summaryShipping.innerHTML = priceHtml(shipping, "rub--sm");
    if (elements.summaryTotal) elements.summaryTotal.innerHTML = priceHtml(total, "rub--lg");

    if (elements.checkoutBtn) elements.checkoutBtn.disabled = itemsCount === 0;

    renderPromoState();
  }

  function renderPromoState() {
    if (!elements.promoInput) return;
    const value = state.appliedPromo || state.promoDraft || "";
    elements.promoInput.value = value;
    elements.promoInput.classList.remove("success", "error");
    if (state.promoStatus) {
      elements.promoInput.classList.add(state.promoStatus);
    }
  }

  function renderProfile() {
    if (!pages.profile || !elements.ordersList) return;
    if (state.orders.length === 0) {
      elements.ordersList.innerHTML = `<div class="empty-cart">Пока нет заказов</div>`;
      return;
    }

    const sorted = [...state.orders].sort((a, b) => (b.orderNumber || 0) - (a.orderNumber || 0));
    elements.ordersList.innerHTML = sorted
      .map((order) => {
        const statusLabel = order.status === "received" ? "Получен" : "Отправлен";
        const statusClass = order.status === "received" ? "received" : "sent";
        const orderNumber = String(order.orderNumber || 0).padStart(5, "0");
        const thumbs = (order.items || [])
          .map((item) => {
            const product = getProduct(item.id);
            if (!product) return "";
            return `<img src="${product.imgDefault}" alt="${product.title}" />`;
          })
          .join("");

        return `
          <div class="order-card">
            <div class="order-header">
              <div class="order-title">Заказ ${orderNumber}</div>
              <div class="order-status ${statusClass}">${statusLabel}</div>
            </div>
            <div class="order-meta">
              <div>Сумма: ${priceHtml(order.total || 0, "rub--sm")}</div>
              <div>Товаров: ${order.itemsCount || 0}</div>
              <div>Оформлен: ${order.createdAt}</div>
              <div>Доставка: ${order.deliveryDate}</div>
              <div>Адрес: ${order.address}</div>
            </div>
            <div class="order-thumbs">${thumbs}</div>
          </div>
        `;
      })
      .join("");
  }

  function updateBadge() {
    const count = getItemsCount();
    if (!elements.badge) return;
    elements.badge.textContent = count;
    elements.badge.style.display = count === 0 ? "none" : "grid";
  }

  function addToCart(id) {
    state.cart[id] = (state.cart[id] || 0) + 1;
    saveState();
    renderCatalog();
    renderCart();
    updateBadge();
  }

  function setQty(id, qty) {
    if (qty <= 0) {
      delete state.cart[id];
    } else {
      state.cart[id] = qty;
    }
    saveState();
    renderCatalog();
    renderCart();
    updateBadge();
  }

  function removeFromCart(id) {
    delete state.cart[id];
    saveState();
    renderCatalog();
    renderCart();
    updateBadge();
  }

  function validatePromo(code) {
    if (code.length !== 6) return false;
    return Boolean(promos[code]);
  }

  function applyPromo(code) {
    if (validatePromo(code)) {
      state.appliedPromo = code;
      state.promoStatus = "success";
      state.promoDraft = code;
    } else {
      state.appliedPromo = null;
      state.promoStatus = "error";
      state.promoDraft = code;
    }
    saveState();
    renderCart();
  }

  function formatDate(date) {
    return date.toLocaleDateString("ru-RU");
  }

  function getNextOrderNumber() {
    const maxOrder = state.orders.reduce((max, order) => {
      return Math.max(max, order.orderNumber || 0);
    }, 0);
    return maxOrder + 1;
  }

  function checkout() {
    const itemsCount = getItemsCount();
    if (itemsCount === 0) return;

    if (elements.overlay) elements.overlay.classList.add("active");
    setTimeout(() => {
      const subtotal = calcSubtotal();
      const discount = calcDiscount(subtotal);
      const shipping = calcShipping(itemsCount);
      const total = subtotal - discount + shipping;
      const now = new Date();

      const order = {
        orderNumber: getNextOrderNumber(),
        items: Object.entries(state.cart).map(([id, qty]) => ({ id, qty })),
        itemsCount,
        total,
        createdAt: formatDate(now),
        deliveryDate: formatDate(new Date(now.getTime() + 4 * 86400000)),
        address: profileData.address,
        status: "sent"
      };

      state.orders.unshift(order);
      state.cart = {};
      state.appliedPromo = null;
      state.promoStatus = "";
      state.promoDraft = "";
      saveState();

      if (elements.overlay) elements.overlay.classList.remove("active");
      window.location.href = "profile.html";
    }, 1200);
  }

  function bindCatalogEvents() {
    const navLinks = document.querySelectorAll(".nav-link[data-tab]");
    navLinks.forEach((link) => {
      link.addEventListener("click", (event) => {
        if (!pages.catalog) return;
        event.preventDefault();
        const tab = link.dataset.tab;
        setActiveTab(tab);
        window.location.hash = tab;
      });
    });

    if (elements.catalogGrid) {
      elements.catalogGrid.addEventListener("click", (event) => {
        const target = event.target;
        const card = target.closest(".product-card");
        if (!card) return;
        const id = card.dataset.id;
        const action = target.dataset.action;
        if (action === "add") addToCart(id);
        if (action === "inc") setQty(id, (state.cart[id] || 0) + 1);
        if (action === "dec") setQty(id, (state.cart[id] || 0) - 1);
      });
    }
  }

  function bindCartEvents() {
    if (elements.cartList) {
      elements.cartList.addEventListener("click", (event) => {
        const target = event.target;
        const item = target.closest(".cart-item");
        if (!item) return;
        const id = item.dataset.id;
        const action = target.dataset.action;
        if (action === "inc") setQty(id, (state.cart[id] || 0) + 1);
        if (action === "dec") setQty(id, (state.cart[id] || 0) - 1);
        if (action === "remove") removeFromCart(id);
      });
    }

    if (elements.promoApply) {
      elements.promoApply.addEventListener("click", () => {
        const code = elements.promoInput.value.trim().toUpperCase();
        applyPromo(code);
      });
    }

    if (elements.promoInput) {
      elements.promoInput.addEventListener("input", () => {
        state.appliedPromo = null;
        state.promoStatus = "";
        state.promoDraft = elements.promoInput.value.trim().toUpperCase();
        saveState();
        renderCart();
      });
    }

    if (elements.checkoutBtn) {
      elements.checkoutBtn.addEventListener("click", checkout);
    }
  }

  function initCatalogTab() {
    if (!pages.catalog) return;
    const hash = window.location.hash.replace("#", "");
    const allowed = ["skates", "decks", "grip", "wheels"];
    const tab = allowed.includes(hash) ? hash : "skates";
    setActiveTab(tab);
  }

  function init() {
    loadState();
    initDemoOrders();
    renderCatalog();
    renderCart();
    renderProfile();
    updateBadge();
    initCatalogTab();
    bindCatalogEvents();
    bindCartEvents();
  }

  init();
})();
