(function () {
  'use strict';

  var CART_KEY = 'claireau_cart_v1';
  var FREE_SHIPPING_THRESHOLD = 60.00;

  var FINISHES = [
    { id: 'chrome-blanc', label: 'Chrome Blanc', img: 'assets/images/finish-chrome-blanc.jpg', bg: 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 65%, #e2e8f0 100%)' },
    { id: 'chrome-rose', label: 'Chrome Rose', img: 'assets/images/finish-chrome-rose.jpg', bg: 'linear-gradient(135deg, #fce7f3 0%, #f5c2d1 65%, #e8a7bc 100%)' },
    { id: 'nickel-brosse', label: 'Nickel Brossé', img: 'assets/images/finish-nickel-brosse.jpg', bg: 'linear-gradient(135deg, #e7e5e0 0%, #d8d5ce 55%, #b8b3a9 100%)' },
    { id: 'noir-mat', label: 'Noir Mat', img: 'assets/images/finish-noir-mat.jpg', bg: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)' }
  ];

  var OFFERS = {
    solo: {
      id: 'solo',
      title: 'Pommeau Filtrant 2.0',
      shortLabel: '1 Pommeau',
      subPrice: 79.00,
      subCompare: 99.00,
      subSaveLabel: '-20 €',
      oncePrice: 99.00,
      onceLine: 'Pommeau + 1er filtre inclus. Sans renouvellement.',
      refillCount: 1,
      refillPrice: 36.00,
      boxDesc: '1× Pommeau Filtrant 2.0, 1× Cartouche 3 étages, 1× Joint universel G1/2", 1× Guide rapide.',
      image: 'assets/images/finish-chrome-blanc.jpg'
    },
    duo: {
      id: 'duo',
      title: 'Pommeau Filtrant 2.0',
      shortLabel: 'Pack Duo (2x)',
      subPrice: 134.00,
      subCompare: 158.00,
      subSaveLabel: '-24 €',
      oncePrice: 168.00,
      onceLine: '2 pommeaux + 2 filtres inclus. Sans renouvellement.',
      refillCount: 2,
      refillPrice: 72.00,
      boxDesc: '2× Pommeaux Filtrants 2.0, 2× Cartouches 3 étages, 2× Joints universels G1/2", 1× Guide rapide.',
      image: 'assets/images/pack-duo-hero.jpg'
    }
  };

  var CROSS_SELL = {
    handle: 'brosse-massante',
    variantId: 'CLR-BRS-01',
    title: 'Brosse Massante',
    price: 24.00,
    compare: 29.00,
    image: 'assets/images/brosse-massante.jpg'
  };

  var state = {
    offer: 'solo',
    finish1: FINISHES[0].id,
    finish2: FINISHES[0].id,
    mode: 'sub',
    freq: 90
  };

  function formatEUR(val) {
    return Number(val || 0).toFixed(2).replace('.', ',') + ' €';
  }

  function finishById(id) {
    return FINISHES.find(function (f) { return f.id === id; }) || FINISHES[0];
  }

  function loadCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch (e) { return []; }
  }

  function saveCart(cart) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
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
    window.clearTimeout(toast._t);
    toast._t = window.setTimeout(function () { toast.classList.remove('is-visible'); }, 2800);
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
    var count = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    var total = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);

    document.querySelectorAll('[data-cart-count]').forEach(function (el) { el.textContent = String(count); });

    var body = document.getElementById('drawer-body');
    var totalEl = document.getElementById('drawer-total-price');
    var meterText = document.getElementById('shipping-meter-text');
    var meterFill = document.getElementById('shipping-meter-fill');
    if (totalEl) totalEl.textContent = formatEUR(total);

    if (meterText && meterFill) {
      if (total >= FREE_SHIPPING_THRESHOLD) {
        meterText.textContent = 'Livraison offerte débloquée !';
        meterFill.style.width = '100%';
      } else {
        meterText.textContent = 'Plus que ' + formatEUR(FREE_SHIPPING_THRESHOLD - total) + ' pour la livraison offerte.';
        meterFill.style.width = Math.min(100, (total / FREE_SHIPPING_THRESHOLD) * 100) + '%';
      }
    }

    if (!body) return;
    if (cart.length === 0) {
      body.innerHTML = '<p style="color:#64748b;text-align:center;padding:36px 8px;">Votre panier est vide.</p>';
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
                '<button type="button" data-qty-minus="' + item.variantId + '" aria-label="Diminuer">−</button>' +
                '<span>' + item.qty + '</span>' +
                '<button type="button" data-qty-plus="' + item.variantId + '" aria-label="Augmenter">+</button>' +
              '</div>' +
              '<strong style="white-space:nowrap;">' + formatEUR(item.price * item.qty) + '</strong>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    if (!cart.some(function (i) { return i.variantId === CROSS_SELL.variantId; })) {
      html += (
        '<div class="clr-upsell-card clr-upsell-card--drawer">' +
          '<div class="clr-upsell-head">' +
            '<strong>Complétez votre Claireau</strong>' +
            '<span class="clr-upsell-badge">Recommandé</span>' +
          '</div>' +
          '<div class="clr-upsell-body">' +
            '<img src="' + CROSS_SELL.image + '" alt="' + CROSS_SELL.title + '">' +
            '<div style="min-width:0;">' +
              '<span class="clr-upsell-title">' + CROSS_SELL.title + '</span>' +
              '<span class="clr-upsell-price">' + formatEUR(CROSS_SELL.price) + ' <del>' + formatEUR(CROSS_SELL.compare) + '</del></span>' +
            '</div>' +
            '<button type="button" class="clr-upsell-btn" data-add-cross>Ajouter</button>' +
          '</div>' +
          '<p class="clr-upsell-note">Se fixe au pommeau filtrant Claireau 2.0. Stimule le cuir chevelu.</p>' +
        '</div>'
      );
    }

    body.innerHTML = html;

    body.querySelectorAll('[data-qty-minus]').forEach(function (b) {
      b.addEventListener('click', function () { updateQty(b.getAttribute('data-qty-minus'), -1); });
    });
    body.querySelectorAll('[data-qty-plus]').forEach(function (b) {
      b.addEventListener('click', function () { updateQty(b.getAttribute('data-qty-plus'), 1); });
    });
    body.querySelectorAll('[data-add-cross]').forEach(function (b) {
      b.addEventListener('click', addCrossSell);
    });
  }

  function updateQty(variantId, delta) {
    var cart = loadCart();
    var next = [];
    cart.forEach(function (item) {
      if (item.variantId === variantId) {
        if (item.qty + delta > 0) {
          item.qty += delta;
          next.push(item);
        }
      } else {
        next.push(item);
      }
    });
    saveCart(next);
    renderCart();
  }

  function addCrossSell() {
    var cart = loadCart();
    var ex = cart.find(function (i) { return i.variantId === CROSS_SELL.variantId; });
    if (ex) ex.qty += 1;
    else cart.push({
      handle: CROSS_SELL.handle,
      variantId: CROSS_SELL.variantId,
      title: CROSS_SELL.title,
      variantLabel: 'Compatible pommeau 2.0',
      price: CROSS_SELL.price,
      image: CROSS_SELL.image,
      qty: 1
    });
    saveCart(cart);
    renderCart();
    openDrawer();
    showToast('Brosse Massante ajoutée');
  }

  function addCurrentProduct() {
    var offer = OFFERS[state.offer];
    var f1 = finishById(state.finish1);
    var f2 = finishById(state.finish2);
    var isSub = state.mode === 'sub';
    var price = isSub ? offer.subPrice : offer.oncePrice;
    var finishesText = state.offer === 'duo' ? (f1.label + ' + ' + f2.label) : f1.label;
    var modeText = isSub
      ? ('Abo ' + offer.refillCount + ' filtre' + (offer.refillCount > 1 ? 's' : '') + ' / ' + state.freq + ' j')
      : 'Achat unique';
    var vid = 'CLR-' + state.offer.toUpperCase() + '-' + state.finish1 + (state.offer === 'duo' ? '-' + state.finish2 : '') + (isSub ? '-SUB' + state.freq : '-ONCE');

    var cart = loadCart();
    var ex = cart.find(function (i) { return i.variantId === vid; });
    if (ex) ex.qty += 1;
    else cart.push({
      handle: offer.id,
      variantId: vid,
      title: state.offer === 'duo' ? 'Pack Duo (2x)' : 'Pommeau Filtrant 2.0',
      variantLabel: finishesText + ' · ' + modeText,
      price: price,
      image: state.offer === 'duo' ? offer.image : f1.img,
      qty: 1
    });
    saveCart(cart);
    renderCart();
    openDrawer();
    showToast('Ajouté au panier');
  }

  function renderSwatchGroup(label, currentId, attr, compact) {
    var cur = finishById(currentId);
    return (
      '<div>' +
        '<span class="variant-label" style="margin-bottom:6px;font-size:11px;">' + label + ' : <strong style="color:var(--clr-ink);text-transform:none;letter-spacing:0;">' + (compact ? cur.label.replace('Chrome ', 'C. ') : cur.label) + '</strong></span>' +
        '<div class="mono-swatch-row">' +
          FINISHES.map(function (f) {
            return '<button type="button" class="swatch-dot' + (f.id === currentId ? ' is-active' : '') + '" ' + attr + '="' + f.id + '" title="' + f.label + '" aria-label="' + label + ' ' + f.label + '"><span class="swatch-fill" style="background:' + f.bg + ';"></span></button>';
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function renderConfigurator() {
    var offer = OFFERS[state.offer];
    var isSub = state.mode === 'sub';
    var activePrice = isSub ? offer.subPrice : offer.oncePrice;

    var priceEl = document.getElementById('mono-price');
    var oldEl = document.getElementById('mono-old-price');
    var savePill = document.getElementById('mono-save-pill');
    var ctaPrice = document.getElementById('mono-cta-price');
    var stickyLabel = document.getElementById('sticky-pdp-label');
    var stickyPrice = document.getElementById('sticky-pdp-price');
    var boxEl = document.getElementById('mono-box-contents');

    if (priceEl) priceEl.textContent = formatEUR(activePrice);
    if (ctaPrice) ctaPrice.textContent = formatEUR(activePrice);
    if (stickyPrice) stickyPrice.textContent = formatEUR(activePrice);
    if (stickyLabel) stickyLabel.textContent = offer.shortLabel + ' · ' + (isSub ? ('Abo ' + state.freq + ' j') : 'Achat unique');
    if (boxEl) boxEl.textContent = offer.boxDesc;

    if (oldEl) {
      if (isSub) {
        oldEl.textContent = formatEUR(offer.subCompare);
        oldEl.hidden = false;
      } else {
        oldEl.hidden = true;
      }
    }
    if (savePill) {
      if (isSub) {
        savePill.textContent = offer.subSaveLabel;
        savePill.hidden = false;
      } else {
        savePill.hidden = true;
      }
    }

    document.querySelectorAll('[data-mono-offer]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-mono-offer') === state.offer);
    });

    var soloNowEl = document.getElementById('offer-price-solo');
    var soloOldEl = document.getElementById('offer-old-solo');
    var duoNowEl = document.getElementById('offer-price-duo');
    var duoOldEl = document.getElementById('offer-old-duo');
    if (soloNowEl) soloNowEl.textContent = (isSub ? 79 : 99) + ' €';
    if (soloOldEl) { soloOldEl.textContent = '99 €'; soloOldEl.hidden = !isSub; }
    if (duoNowEl) duoNowEl.textContent = (isSub ? 134 : 168) + ' €';
    if (duoOldEl) { duoOldEl.textContent = (isSub ? 158 : 198) + ' €'; duoOldEl.hidden = false; }

    var swatchContainer = document.getElementById('mono-swatches');
    if (swatchContainer) {
      if (state.offer === 'duo') {
        swatchContainer.classList.add('is-duo');
        swatchContainer.innerHTML =
          renderSwatchGroup('Pommeau 1', state.finish1, 'data-f1', true) +
          renderSwatchGroup('Pommeau 2', state.finish2, 'data-f2', true);
      } else {
        swatchContainer.classList.remove('is-duo');
        swatchContainer.innerHTML = renderSwatchGroup('Couleur', state.finish1, 'data-f1', false);
      }

      swatchContainer.querySelectorAll('[data-f1]').forEach(function (b) {
        b.addEventListener('click', function () {
          state.finish1 = b.getAttribute('data-f1');
          var mainImg = document.getElementById('pdp-main-img');
          var fObj = finishById(state.finish1);
          if (mainImg && fObj.img) mainImg.src = fObj.img;
          renderConfigurator();
        });
      });
      swatchContainer.querySelectorAll('[data-f2]').forEach(function (b) {
        b.addEventListener('click', function () {
          state.finish2 = b.getAttribute('data-f2');
          var mainImg = document.getElementById('pdp-main-img');
          var fObj = finishById(state.finish2);
          if (mainImg && fObj.img) mainImg.src = fObj.img;
          renderConfigurator();
        });
      });
    }

    // Subscription cards: crystal-clear "Aujourd'hui" vs "Puis dans 90 j"
    var subContainer = document.getElementById('mono-sub-container');
    if (subContainer) {
      var subTitle = offer.refillCount === 1
        ? ('Pommeau + Abo filtres (' + offer.subSaveLabel + ')')
        : ('Pack Duo + Abo filtres (' + offer.subSaveLabel + ')');
      var todayLine = offer.refillCount === 1
        ? 'Aujourd\'hui : 1 pommeau + 1er filtre inclus'
        : 'Aujourd\'hui : 2 pommeaux + 2 filtres inclus';
      var nextLine = offer.refillCount === 1
        ? ('Puis dans 90 j : 1 filtre neuf à ' + formatEUR(offer.refillPrice) + ' / 3 mois')
        : ('Puis dans 90 j : 2 filtres neufs à ' + formatEUR(offer.refillPrice) + ' / 3 mois');
      var onceToday = offer.refillCount === 1
        ? '1 pommeau + 1er filtre inclus. Aucun envoi ensuite.'
        : '2 pommeaux + 2 filtres inclus. Aucun envoi ensuite.';

      subContainer.innerHTML =
        '<div class="sub-card' + (isSub ? ' is-active' : '') + '">' +
          '<button type="button" class="sub-card-btn" data-mode="sub" role="radio" aria-checked="' + (isSub ? 'true' : 'false') + '" style="padding:12px 14px 8px;">' +
            '<span class="sub-card-left"><span class="sub-radio" aria-hidden="true"></span><span class="sub-title">' + subTitle + '</span></span>' +
            '<span class="sub-right"><span class="sub-price-now">' + formatEUR(offer.subPrice) + '</span></span>' +
          '</button>' +
          '<div class="sub-details" style="padding:0 14px 12px 42px;gap:3px;">' +
            '<div class="sub-compact-line"><strong>' + todayLine + '</strong></div>' +
            '<span class="sub-compact-muted">' + nextLine + ' · Sans engagement, annulable en 1 clic.</span>' +
          '</div>' +
        '</div>' +
        '<div class="sub-card' + (!isSub ? ' is-active' : '') + '">' +
          '<button type="button" class="sub-card-btn" data-mode="once" role="radio" aria-checked="' + (!isSub ? 'true' : 'false') + '" style="padding:12px 14px 6px;align-items:center;">' +
            '<span class="sub-card-left"><span class="sub-radio" aria-hidden="true"></span><span class="sub-title">Achat unique (sans abo)</span></span>' +
            '<span class="sub-right"><span class="sub-price-now">' + formatEUR(offer.oncePrice) + '</span></span>' +
          '</button>' +
          '<div class="sub-details" style="padding:0 14px 11px 42px;">' +
            '<span class="sub-compact-muted">' + onceToday + '</span>' +
          '</div>' +
        '</div>';

      subContainer.querySelectorAll('[data-mode]').forEach(function (b) {
        b.addEventListener('click', function () { state.mode = b.getAttribute('data-mode'); renderConfigurator(); });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var paramOffer = new URLSearchParams(window.location.search).get('offer');
    if (paramOffer === 'duo' || paramOffer === 'solo') state.offer = paramOffer;

    document.querySelectorAll('[data-mono-offer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.offer = btn.getAttribute('data-mono-offer');
        var mainImg = document.getElementById('pdp-main-img');
        if (mainImg) {
          mainImg.src = state.offer === 'duo' ? OFFERS.duo.image : finishById(state.finish1).img;
        }
        renderConfigurator();
      });
    });

    document.querySelectorAll('[data-mono-add]').forEach(function (btn) {
      btn.addEventListener('click', addCurrentProduct);
    });

    document.querySelectorAll('[data-add-upsell]').forEach(function (btn) {
      btn.addEventListener('click', addCrossSell);
    });

    document.querySelectorAll('[data-open-cart]').forEach(function (b) { b.addEventListener('click', openDrawer); });
    document.querySelectorAll('[data-close-cart]').forEach(function (b) { b.addEventListener('click', closeDrawer); });

    var checkout = document.getElementById('drawer-checkout-btn');
    if (checkout) checkout.addEventListener('click', function () { showToast('Aperçu local : connectez Shopify pour finaliser.'); });

    var menuBtn = document.getElementById('menu-toggle');
    var mobileNav = document.getElementById('mobile-nav');
    if (menuBtn && mobileNav) menuBtn.addEventListener('click', function () { mobileNav.classList.toggle('is-open'); });

    var mainImg = document.getElementById('pdp-main-img');
    var thumbs = Array.prototype.slice.call(document.querySelectorAll('.pdp-thumb'));
    var currentSlide = 0;

    function goToSlide(idx) {
      if (!thumbs.length) return;
      currentSlide = (idx + thumbs.length) % thumbs.length;
      var target = thumbs[currentSlide];
      if (mainImg && target) mainImg.src = target.getAttribute('data-src');
      thumbs.forEach(function (x, i) { x.classList.toggle('is-active', i === currentSlide); });
    }

    thumbs.forEach(function (t, i) {
      t.addEventListener('click', function () { goToSlide(i); });
    });

    var prevBtn = document.getElementById('pdp-prev');
    var nextBtn = document.getElementById('pdp-next');
    if (prevBtn) prevBtn.addEventListener('click', function () { goToSlide(currentSlide - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { goToSlide(currentSlide + 1); });

    // Touch swipe left/right on product gallery
    var galMain = document.getElementById('pdp-gallery-main');
    if (galMain && thumbs.length > 1) {
      var swipeStartX = 0;
      var swipeStartY = 0;
      galMain.addEventListener('touchstart', function (e) {
        if (!e.touches || !e.touches[0]) return;
        swipeStartX = e.touches[0].clientX;
        swipeStartY = e.touches[0].clientY;
      }, { passive: true });
      galMain.addEventListener('touchend', function (e) {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        var dx = e.changedTouches[0].clientX - swipeStartX;
        var dy = e.changedTouches[0].clientY - swipeStartY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          goToSlide(dx < 0 ? currentSlide + 1 : currentSlide - 1);
        }
      }, { passive: true });
    }

    document.querySelectorAll('.faq-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.faq-item');
        if (!item) return;
        var open = item.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });

    document.querySelectorAll('.pdp-article-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var card = btn.closest('.pdp-res-card');
        if (!card) return;
        var open = card.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.textContent = open ? 'Refermer ↑' : 'Lire le mini-article →';
      });
    });

    var nlForm = document.getElementById('pdp-newsletter-form');
    if (nlForm) {
      nlForm.addEventListener('submit', function (e) {
        e.preventDefault();
        showToast('Merci ! Votre inscription à la newsletter est enregistrée.');
        nlForm.reset();
      });
    }

    renderConfigurator();
    renderCart();

    function updateDispatchUrgency() {
      var el = document.getElementById('pdp-dispatch-text');
      if (!el) return;
      var now = new Date();
      var day = now.getDay();
      var cutoff = new Date(now);
      cutoff.setHours(15, 0, 0, 0);

      if (day === 0 || day === 6) {
        el.innerHTML = '<strong>En stock</strong> · Expédié dès lundi matin';
        return;
      }
      if (now < cutoff) {
        var diffMin = Math.max(1, Math.floor((cutoff - now) / 60000));
        var h = Math.floor(diffMin / 60);
        var m = diffMin % 60;
        var timeLeft = (h > 0 ? (h + 'h ') : '') + String(m).padStart(2, '0') + 'm';
        el.innerHTML = '<strong>Expédié aujourd\'hui</strong> · Encore ' + timeLeft + ' (avant 15h)';
      } else {
        el.innerHTML = '<strong>En stock</strong> · Expédié demain matin';
      }
    }
    updateDispatchUrgency();
    window.setInterval(updateDispatchUrgency, 60000);

    // Smooth Pointer-Events Before/After comparison sliders (desktop + mobile touch)
    document.querySelectorAll('.ba-compare').forEach(function (wrap) {
      var range = wrap.querySelector('.ba-compare-range');
      var dragging = false;
      var nudgeTimers = [];

      function setPos(v) {
        var clamped = Math.max(3, Math.min(97, Number(v)));
        wrap.style.setProperty('--pos', clamped + '%');
        if (range) range.value = String(Math.round(clamped));
      }

      function updateFromClientX(clientX) {
        var rect = wrap.getBoundingClientRect();
        if (!rect.width) return;
        var pct = ((clientX - rect.left) / rect.width) * 100;
        setPos(pct);
      }

      function cancelNudge() {
        wrap.dataset.interacted = '1';
        nudgeTimers.forEach(function (t) { window.clearTimeout(t); });
        nudgeTimers = [];
      }

      wrap.addEventListener('pointerdown', function (e) {
        cancelNudge();
        dragging = true;
        if (wrap.setPointerCapture) { try { wrap.setPointerCapture(e.pointerId); } catch (err) {} }
        updateFromClientX(e.clientX);
      });

      wrap.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        updateFromClientX(e.clientX);
      });

      function stopDrag(e) {
        if (!dragging) return;
        dragging = false;
        if (wrap.releasePointerCapture) { try { wrap.releasePointerCapture(e.pointerId); } catch (err) {} }
      }
      wrap.addEventListener('pointerup', stopDrag);
      wrap.addEventListener('pointercancel', stopDrag);

      if (range) range.addEventListener('input', function () { cancelNudge(); setPos(range.value); });
      wrap._scheduleNudge = function () {
        if (wrap.dataset.nudged || wrap.dataset.interacted) return;
        wrap.dataset.nudged = '1';
        nudgeTimers.push(window.setTimeout(function () { if (!wrap.dataset.interacted) setPos(38); }, 350));
        nudgeTimers.push(window.setTimeout(function () { if (!wrap.dataset.interacted) setPos(62); }, 750));
        nudgeTimers.push(window.setTimeout(function () { if (!wrap.dataset.interacted) setPos(50); }, 1150));
      };
      setPos(50);
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            var cmp = entry.target.querySelector('.ba-compare');
            if (cmp && cmp._scheduleNudge) cmp._scheduleNudge();
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });
      document.querySelectorAll('.clr-reveal').forEach(function (el) { io.observe(el); });
    } else {
      document.querySelectorAll('.clr-reveal').forEach(function (el) { el.classList.add('is-in'); });
    }
  });
})();
