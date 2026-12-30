(function () {
  'use strict';

  var CART_KEY = 'claireau_cart_v1';
  var FREE_SHIPPING_THRESHOLD = 60.00;
  var catalog = window.CLAIREAU_CATALOG || [];

  function formatEUR(val) {
    return Number(val || 0).toFixed(2).replace('.', ',') + ' €';
  }

  function loadCart() {
    try {
      var raw = window.localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(cart) {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch (e) {}
  }

  function findProduct(handle) {
    return catalog.find(function (p) { return p.handle === handle; }) || null;
  }

  function showToast(msg) {
    var toast = document.getElementById('claireau-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'claireau-toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('is-visible');
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 3200);
  }

  function getCartCount(cart) {
    return cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
  }

  function getCartTotal(cart) {
    return cart.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
  }

  function addToCart(handle, variantId, qty) {
    var prod = findProduct(handle);
    if (!prod) return;
    var variant = (prod.variants || []).find(function (v) { return v.id === variantId; }) || prod.variants[0];
    var cart = loadCart();
    var existing = cart.find(function (i) { return i.variantId === variant.id; });
    if (existing) {
      existing.qty += (qty || 1);
    } else {
      cart.push({
        handle: prod.handle,
        variantId: variant.id,
        title: prod.title,
        variantLabel: variant.label,
        price: variant.price,
        image: prod.image,
        qty: qty || 1
      });
    }
    saveCart(cart);
    renderCart();
    openDrawer();
    showToast('Ajouté au panier : ' + prod.title);
  }

  function updateQty(variantId, delta) {
    var cart = loadCart();
    var next = [];
    cart.forEach(function (item) {
      if (item.variantId === variantId) {
        var newQty = item.qty + delta;
        if (newQty > 0) {
          item.qty = newQty;
          next.push(item);
        }
      } else {
        next.push(item);
      }
    });
    saveCart(next);
    renderCart();
  }

  function openDrawer() {
    var d = document.getElementById('cart-drawer');
    var b = document.getElementById('drawer-backdrop');
    if (d) d.classList.add('is-open');
    if (b) b.classList.add('is-open');
  }

  function closeDrawer() {
    var d = document.getElementById('cart-drawer');
    var b = document.getElementById('drawer-backdrop');
    if (d) d.classList.remove('is-open');
    if (b) b.classList.remove('is-open');
  }

  function renderCart() {
    var cart = loadCart();
    var count = getCartCount(cart);
    var total = getCartTotal(cart);

    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = String(count);
    });

    var body = document.getElementById('drawer-body');
    var totalEl = document.getElementById('drawer-total-price');
    var meterText = document.getElementById('shipping-meter-text');
    var meterFill = document.getElementById('shipping-meter-fill');

    if (totalEl) totalEl.textContent = formatEUR(total);

    if (meterText && meterFill) {
      if (total >= FREE_SHIPPING_THRESHOLD) {
        meterText.textContent = 'Livraison suivie en France offerte débloquée !';
        meterFill.style.width = '100%';
      } else {
        var rem = FREE_SHIPPING_THRESHOLD - total;
        meterText.textContent = 'Plus que ' + formatEUR(rem) + ' pour la livraison offerte.';
        meterFill.style.width = Math.min(100, (total / FREE_SHIPPING_THRESHOLD) * 100) + '%';
      }
    }

    if (!body) return;
    if (cart.length === 0) {
      body.innerHTML = '<p style="color:#64748b;text-align:center;padding:36px 8px;">Votre panier est vide.<br><a href="collections.html" style="color:#0f766e;font-weight:700;display:inline-block;margin-top:8px;">Découvrir la collection →</a></p>';
      return;
    }

    var html = cart.map(function (item) {
      return (
        '<div class="cart-item">' +
          '<img src="' + item.image + '" alt="' + item.title + '">' +
          '<div>' +
            '<p class="cart-item-title">' + item.title + '</p>' +
            '<div class="cart-item-var">' + item.variantLabel + '</div>' +
            '<div class="cart-item-row">' +
              '<div class="qty-ctrl">' +
                '<button type="button" data-qty-minus="' + item.variantId + '" aria-label="Diminuer la quantité">−</button>' +
                '<span>' + item.qty + '</span>' +
                '<button type="button" data-qty-plus="' + item.variantId + '" aria-label="Augmenter la quantité">+</button>' +
              '</div>' +
              '<strong>' + formatEUR(item.price * item.qty) + '</strong>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    var hasRefill = cart.some(function (i) { return i.handle.indexOf('recharge') !== -1; });
    if (!hasRefill) {
      html += (
        '<div class="cart-upsell">' +
          '<div><strong>Pack 2 recharges (-15 %)</strong><br><span style="color:#64748b">33,90 € <del>39,90 €</del> · 6 mois</span></div>' +
          '<button type="button" class="btn-card-add" style="background:#0f766e;" data-add-upsell="pack-2-recharges-kdf55" data-upsell-price="33.90">+ Ajouter</button>' +
        '</div>'
      );
    }

    body.innerHTML = html;

    body.querySelectorAll('[data-qty-minus]').forEach(function (btn) {
      btn.addEventListener('click', function () { updateQty(btn.getAttribute('data-qty-minus'), -1); });
    });
    body.querySelectorAll('[data-qty-plus]').forEach(function (btn) {
      btn.addEventListener('click', function () { updateQty(btn.getAttribute('data-qty-plus'), 1); });
    });
    body.querySelectorAll('[data-add-upsell]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var handle = btn.getAttribute('data-add-upsell');
        var customPrice = parseFloat(btn.getAttribute('data-upsell-price'));
        var prod = findProduct(handle);
        if (!prod) return;
        var v = prod.variants[0];
        var c = loadCart();
        var ex = c.find(function (i) { return i.variantId === v.id; });
        if (ex) ex.qty += 1;
        else c.push({ handle: prod.handle, variantId: v.id, title: prod.title + ' (-15 %)', variantLabel: v.label, price: isNaN(customPrice) ? v.price : customPrice, image: prod.image, qty: 1 });
        saveCart(c);
        renderCart();
        showToast('Offre -15 % ajoutée au panier');
      });
    });
  }

  function renderProductCards(targetEl, items) {
    if (!targetEl) return;
    targetEl.innerHTML = items.map(function (p) {
      var priceOldHtml = p.compareAt ? '<span class="price-old">' + formatEUR(p.compareAt) + '</span>' : '';
      var badgeHtml = p.badge ? '<span class="product-badge">' + p.badge + '</span>' : '';
      return (
        '<article class="product-card">' +
          '<a href="product.html?handle=' + encodeURIComponent(p.handle) + '" class="product-media">' +
            badgeHtml +
            '<img src="' + p.image + '" alt="' + p.title + '" loading="lazy">' +
          '</a>' +
          '<div class="product-body">' +
            '<span class="product-cat">' + p.categoryLabel + '</span>' +
            '<h3 class="product-title"><a href="product.html?handle=' + encodeURIComponent(p.handle) + '">' + p.title + '</a></h3>' +
            '<p class="product-desc">' + p.shortDesc + '</p>' +
            '<div class="product-footer">' +
              '<div class="price-wrap"><span class="price-now">' + formatEUR(p.price) + '</span>' + priceOldHtml + '</div>' +
              '<button type="button" class="btn-card-add" data-quick-add="' + p.handle + '">Ajouter</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    targetEl.querySelectorAll('[data-quick-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        addToCart(btn.getAttribute('data-quick-add'), null, 1);
      });
    });
  }

  function initFeatured() {
    var el = document.getElementById('featured-products-grid');
    if (el) {
      renderProductCards(el, catalog.filter(function (p) { return p.featured; }).slice(0, 6));
    }
  }

  function initCollections() {
    var grid = document.getElementById('collections-grid');
    if (!grid) return;
    renderProductCards(grid, catalog);

    document.querySelectorAll('[data-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-filter');
        document.querySelectorAll('[data-filter]').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        var list = cat === 'all' ? catalog : catalog.filter(function (p) { return p.category === cat; });
        renderProductCards(grid, list);
      });
    });
  }

  function initProductPage() {
    var container = document.getElementById('pdp-root');
    if (!container) return;

    var params = new URLSearchParams(window.location.search);
    var handle = params.get('handle') || catalog[0].handle;
    var prod = findProduct(handle) || catalog[0];
    var selectedVariant = prod.variants[0];

    var purchaseMode = 'sub'; // 'sub' (default, Plus Populaire) or 'once'
    var subFrequency = 90; // 60 | 90 | 120 jours
    var isRefillProduct = prod.handle.indexOf('recharge') !== -1;

    document.title = prod.title + ' — Claireau';
    var crumb = document.getElementById('pdp-crumb-title');
    if (crumb) crumb.textContent = prod.title;

    var titleEl = document.getElementById('pdp-title');
    var catEl = document.getElementById('pdp-cat');
    var descEl = document.getElementById('pdp-desc');
    var mainImg = document.getElementById('pdp-main-img');
    var thumbsEl = document.getElementById('pdp-thumbs');
    var specsEl = document.getElementById('pdp-specs');
    var variantsEl = document.getElementById('pdp-variants');
    var offerEl = document.getElementById('pdp-offers');
    var priceEl = document.getElementById('pdp-price');
    var oldEl = document.getElementById('pdp-old-price');
    var saveEl = document.getElementById('pdp-save-pill');
    var ctaLabelEl = document.getElementById('pdp-cta-price');
    var stickyLabel = document.getElementById('sticky-pdp-label');
    var stickyPrice = document.getElementById('sticky-pdp-price');

    if (titleEl) {
      if (prod.handle === 'pommeau-filtrant-essentiel-kdf55') {
        titleEl.innerHTML = 'Pommeau Filtrant Essentiel <span style="display:inline-block;vertical-align:middle;font-size:11px;font-weight:700;letter-spacing:0.06em;color:var(--clr-accent);background:var(--clr-accent-soft);border:1px solid var(--clr-accent-border);padding:3px 8px;border-radius:999px;margin-left:6px;">KDF-55</span>';
      } else {
        titleEl.textContent = prod.title;
      }
    }
    if (catEl) catEl.textContent = prod.categoryLabel;
    if (descEl) {
      descEl.textContent = prod.handle === 'pommeau-filtrant-essentiel-kdf55'
        ? 'Réduit le chlore et les résidus pour une peau douce et des cheveux brillants.'
        : (prod.shortDesc || prod.description);
    }
    if (mainImg) { mainImg.src = prod.gallery[0]; mainImg.alt = prod.title; }

    function getSubPricing() {
      var oncePrice = selectedVariant.price;
      var onceCompare = (selectedVariant.compareAt && selectedVariant.compareAt > oncePrice) ? selectedVariant.compareAt : oncePrice;
      var subDiscount = isRefillProduct ? Math.round(oncePrice * 0.20 * 100) / 100 : (oncePrice >= 90 ? 16.00 : 14.00);
      var subPrice = Math.max(0, Math.round((oncePrice - subDiscount) * 100) / 100);
      var refillPrice = isRefillProduct ? subPrice : 19.90;
      return {
        oncePrice: oncePrice,
        onceCompare: onceCompare,
        subPrice: subPrice,
        subSavings: Math.round((oncePrice - subPrice) * 100) / 100,
        refillPrice: refillPrice
      };
    }

    function updatePriceUI() {
      var p = getSubPricing();
      var activePrice = purchaseMode === 'sub' ? p.subPrice : p.oncePrice;
      var comparePrice = purchaseMode === 'sub' ? p.oncePrice : (p.onceCompare > p.oncePrice ? p.onceCompare : 0);

      if (priceEl) priceEl.textContent = formatEUR(activePrice);
      if (ctaLabelEl) ctaLabelEl.textContent = formatEUR(activePrice);
      if (stickyPrice) stickyPrice.textContent = formatEUR(activePrice);
      if (stickyLabel) {
        stickyLabel.textContent = (purchaseMode === 'sub' ? ('Abo ' + subFrequency + ' j') : 'Achat unique') + ' · ' + selectedVariant.label;
      }
      if (oldEl && saveEl) {
        if (comparePrice > activePrice + 0.01) {
          oldEl.textContent = formatEUR(comparePrice);
          oldEl.hidden = false;
          saveEl.textContent = 'Économisez ' + formatEUR(comparePrice - activePrice);
          saveEl.hidden = false;
        } else {
          oldEl.hidden = true;
          saveEl.hidden = true;
        }
      }
      renderOffers();
    }

    function renderOffers() {
      if (!offerEl) return;
      var p = getSubPricing();
      var isSub = purchaseMode === 'sub';
      var line1 = isRefillProduct
        ? 'Livraison automatique sans engagement'
        : 'Une fois : ' + prod.title + ' (1re cartouche incluse)';

      offerEl.className = 'sub-selector';
      offerEl.innerHTML =
        '<div class="sub-card' + (isSub ? ' is-active' : '') + '">' +
          '<div class="sub-card-banner">Plus Populaire</div>' +
          '<button type="button" class="sub-card-btn" data-mode="sub" role="radio" aria-checked="' + (isSub ? 'true' : 'false') + '">' +
            '<span class="sub-card-left">' +
              '<span class="sub-radio" aria-hidden="true"></span>' +
              '<span class="sub-title">Avec livraison régulière de filtres</span>' +
            '</span>' +
            '<span class="sub-right">' +
              '<span class="sub-price-now">' + formatEUR(p.subPrice) + '</span>' +
              '<span class="sub-price-old">' + formatEUR(p.oncePrice) + '</span><br>' +
              '<span class="sub-save-tag">-' + formatEUR(p.subSavings) + '</span>' +
            '</span>' +
          '</button>' +
          '<div class="sub-details">' +
            '<span>' + line1 + '</span>' +
            '<div class="sub-freq-row">' +
              '<label for="sub-freq-select">Fréquence :</label>' +
              '<select id="sub-freq-select" class="sub-freq-select">' +
                '<option value="60"' + (subFrequency === 60 ? ' selected' : '') + '>Tous les 60 jours</option>' +
                '<option value="90"' + (subFrequency === 90 ? ' selected' : '') + '>Tous les 90 jours (recommandé)</option>' +
                '<option value="120"' + (subFrequency === 120 ? ' selected' : '') + '>Tous les 120 jours</option>' +
              '</select>' +
              '<span>· <strong>' + formatEUR(p.refillPrice) + '</strong> / filtre</span>' +
            '</div>' +
            '<span>Annulez ou modifiez à tout moment, sans engagement</span>' +
            '<span class="sub-warranty-pill">✓ Extension de garantie offerte</span>' +
          '</div>' +
        '</div>' +
        '<div class="sub-card' + (!isSub ? ' is-active' : '') + '">' +
          '<button type="button" class="sub-card-btn" data-mode="once" role="radio" aria-checked="' + (!isSub ? 'true' : 'false') + '" style="align-items:center;">' +
            '<span class="sub-card-left" style="align-items:center;">' +
              '<span class="sub-radio" aria-hidden="true"></span>' +
              '<span class="sub-title">Achat Unique</span>' +
            '</span>' +
            '<span class="sub-right"><span class="sub-price-now">' + formatEUR(p.oncePrice) + '</span></span>' +
          '</button>' +
        '</div>' +
        '<div class="pdp-crosssell">' +
          '<div class="pdp-crosssell-head"><strong>Complétez votre Claireau</strong><span class="pdp-crosssell-badge">Recommandé</span></div>' +
          '<div class="pdp-crosssell-body">' +
            '<img src="assets/images/product-pack.jpg" alt="Duo Brosse & Éponge Corps" loading="lazy">' +
            '<div><span class="pdp-crosssell-title">Duo Brosse &amp; Éponge Corps</span><span class="pdp-crosssell-price">16,00 € <del>20,00 €</del></span></div>' +
            '<button type="button" class="btn-card-add" id="pdp-crosssell-add">Ajouter</button>' +
          '</div>' +
          '<p class="pdp-crosssell-note">Soin doux du corps &amp; du dos pour accompagner votre routine sous eau filtrée.</p>' +
        '</div>';

      offerEl.querySelectorAll('[data-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          purchaseMode = btn.getAttribute('data-mode');
          updatePriceUI();
        });
      });

      var freqSel = document.getElementById('sub-freq-select');
      if (freqSel) {
        freqSel.addEventListener('change', function () {
          subFrequency = Number(freqSel.value) || 90;
          purchaseMode = 'sub';
          updatePriceUI();
        });
      }

      var crossBtn = document.getElementById('pdp-crosssell-add');
      if (crossBtn) {
        crossBtn.addEventListener('click', function () {
          var acc = findProduct('duo-brosse-eponge-corps');
          if (!acc) return;
          var c = loadCart();
          var v = acc.variants[0];
          var ex = c.find(function (i) { return i.variantId === v.id; });
          if (ex) ex.qty += 1;
          else c.push({ handle: acc.handle, variantId: v.id, title: acc.title, variantLabel: 'Offre recommandée (-20 %)', price: 16.00, image: acc.image, qty: 1 });
          saveCart(c);
          renderCart();
          openDrawer();
          showToast('Duo Brosse & Éponge ajouté !');
        });
      }
    }

    if (thumbsEl) {
      thumbsEl.innerHTML = prod.gallery.map(function (src, idx) {
        return '<button type="button" class="pdp-thumb' + (idx === 0 ? ' is-active' : '') + '" data-src="' + src + '" aria-label="Vue ' + (idx + 1) + '"><img src="' + src + '" alt="' + prod.title + ' vue ' + (idx + 1) + '" loading="lazy"></button>';
      }).join('');
      thumbsEl.querySelectorAll('.pdp-thumb').forEach(function (t) {
        t.addEventListener('click', function () {
          if (mainImg) mainImg.src = t.getAttribute('data-src');
          thumbsEl.querySelectorAll('.pdp-thumb').forEach(function (x) { x.classList.remove('is-active'); });
          t.classList.add('is-active');
        });
      });
    }

    var variantNameEl = document.getElementById('pdp-variant-name');
    var swatchColors = {
      'Chrome Brossé': 'linear-gradient(135deg, #f1f5f9 0%, #94a3b8 48%, #475569 100%)',
      'Blanc Perle': 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 65%, #e2e8f0 100%)',
      'Noir Carbone': 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
      'Gris Platine': 'linear-gradient(135deg, #cbd5e1 0%, #64748b 100%)',
      'Inox Chromé 1,5 m': 'linear-gradient(135deg, #f1f5f9 0%, #94a3b8 100%)',
      'Noir Mat 1,5 m': 'linear-gradient(135deg, #334155 0%, #0f172a 100%)'
    };

    if (variantsEl) {
      if (variantNameEl) variantNameEl.textContent = selectedVariant.label;
      var useSwatches = prod.variants.every(function (v) { return Boolean(swatchColors[v.label]); });
      if (useSwatches) {
        variantsEl.classList.add('swatch-row');
        variantsEl.innerHTML = prod.variants.map(function (v, idx) {
          return '<button type="button" class="swatch-dot' + (idx === 0 ? ' is-active' : '') + '" data-var-id="' + v.id + '" title="' + v.label + '" aria-label="Finition ' + v.label + '"><span class="swatch-fill" style="background:' + swatchColors[v.label] + ';"></span></button>';
        }).join('');
      } else {
        variantsEl.classList.remove('swatch-row');
        variantsEl.innerHTML = prod.variants.map(function (v, idx) {
          return '<button type="button" class="variant-chip' + (idx === 0 ? ' is-active' : '') + '" data-var-id="' + v.id + '">' + v.label + '</button>';
        }).join('');
      }
      variantsEl.querySelectorAll('[data-var-id]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          var id = chip.getAttribute('data-var-id');
          selectedVariant = prod.variants.find(function (v) { return v.id === id; }) || prod.variants[0];
          if (variantNameEl) variantNameEl.textContent = selectedVariant.label;
          variantsEl.querySelectorAll('[data-var-id]').forEach(function (x) { x.classList.remove('is-active'); });
          chip.classList.add('is-active');
          updatePriceUI();
        });
      });
    }

    if (specsEl) {
      specsEl.innerHTML = prod.specs.map(function (s) {
        return '<li><span style="color:#0f766e;font-weight:800;">✓</span><span>' + s + '</span></li>';
      }).join('');
    }

    document.querySelectorAll('[data-add-current]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = getSubPricing();
        if (purchaseMode === 'once') {
          addToCart(prod.handle, selectedVariant.id, 1);
        } else {
          var c = loadCart();
          var subId = selectedVariant.id + '-SUB-' + subFrequency;
          var subLabel = selectedVariant.label + ' · Abo filtre tous les ' + subFrequency + ' j (' + formatEUR(p.refillPrice) + ')';
          var ex = c.find(function (i) { return i.variantId === subId; });
          if (ex) ex.qty += 1;
          else c.push({ handle: prod.handle, variantId: subId, title: prod.title + ' (Abonnement)', variantLabel: subLabel, price: p.subPrice, image: prod.image, qty: 1 });
          saveCart(c);
          renderCart();
          openDrawer();
          showToast('Abonnement ajouté au panier');
        }
      });
    });

    updatePriceUI();

    var related = document.getElementById('pdp-related');
    if (related) {
      renderProductCards(related, catalog.filter(function (p) { return p.handle !== prod.handle; }).slice(0, 3));
    }
  }

  function initGlobalUI() {
    document.querySelectorAll('[data-open-cart]').forEach(function (btn) {
      btn.addEventListener('click', openDrawer);
    });
    document.querySelectorAll('[data-close-cart]').forEach(function (btn) {
      btn.addEventListener('click', closeDrawer);
    });

    var menuBtn = document.getElementById('menu-toggle');
    var mobileNav = document.getElementById('mobile-nav');
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener('click', function () {
        mobileNav.classList.toggle('is-open');
      });
    }

    var checkoutBtn = document.getElementById('drawer-checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', function () {
        showToast('Aperçu local : connectez Shopify pour finaliser le paiement.');
      });
    }

    document.querySelectorAll('.faq-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.faq-item');
        if (!item) return;
        var open = item.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });

    var contactForm = document.getElementById('contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', function (e) {
        e.preventDefault();
        showToast('Merci ! Votre message a bien été simulé en mode aperçu local.');
        contactForm.reset();
      });
    }

    renderCart();
  }

  document.addEventListener('DOMContentLoaded', function () {
    initGlobalUI();
    initFeatured();
    initCollections();
    initProductPage();

    document.querySelectorAll('[data-home-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        addToCart(btn.getAttribute('data-home-add'), null, 1);
      });
    });
  });

  window.ClaireauCart = { add: addToCart, open: openDrawer, close: closeDrawer };
})();
