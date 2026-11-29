(function () {
  const cfg = window.DS_CONFIG || {};
  const lang = cfg.lang || 'en';
  const i18n = cfg.i18n || {};
  const BASKET_KEY = 'ds_basket_v1';

  // Mobile menu toggle
  const menuBtn = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  // Toast helper
  const toastEl = document.getElementById('ds-toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // Basket state
  function loadBasket() {
    try {
      const raw = localStorage.getItem(BASKET_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveBasket(items) {
    try {
      localStorage.setItem(BASKET_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }

  function formatKes(num) {
    return 'KES ' + Number(num || 0).toLocaleString('en-KE');
  }

  const basketBar = document.getElementById('basket-bar');
  const basketSummaryEl = document.getElementById('basket-bar-summary');
  const basketModal = document.getElementById('basket-modal');
  const basketListEl = document.getElementById('basket-items-list');
  const basketTotalEl = document.getElementById('basket-total-amount');
  const basketNotesEl = document.getElementById('basket-notes');
  const basketSendWaEl = document.getElementById('basket-send-wa');
  const basketClearBtn = document.getElementById('basket-clear-btn');
  const openBasketBtn = document.getElementById('open-basket-btn');

  function buildWhatsAppOrderUrl(items, notes) {
    const num = String(cfg.whatsapp || '').replace(/[^\d]/g, '');
    if (!num) return '#';
    const lines = [i18n.waHeader || 'Hello Diani Sparkles, I would like to place an order:', ''];
    let total = 0;
    items.forEach((it) => {
      const lineTotal = it.priceKes * it.qty;
      total += lineTotal;
      const itemName = (lang === 'sw' && it.nameSw) ? it.nameSw : (it.nameEn || it.name);
      const optLabel = (lang === 'sw' && it.optionSw) ? it.optionSw : (it.optionEn || it.optionLabel || '');
      const label = optLabel ? `${itemName} (${optLabel})` : itemName;
      lines.push(`• ${it.qty}x ${label} — ${formatKes(lineTotal)}`);
    });
    lines.push('', `${i18n.waTotal || 'Estimated total:'} ${formatKes(total)}`);
    if (notes && notes.trim()) {
      lines.push(`${i18n.waNotes || 'Notes:'} ${notes.trim()}`);
    }
    return `https://wa.me/${num}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function renderBasket() {
    const items = loadBasket();
    const count = items.reduce((sum, it) => sum + it.qty, 0);
    const total = items.reduce((sum, it) => sum + it.priceKes * it.qty, 0);

    if (basketBar && basketSummaryEl) {
      if (count > 0) {
        const unit = count === 1 ? (i18n.itemSingular || 'item') : (i18n.itemPlural || 'items');
        basketSummaryEl.textContent = `${count} ${unit} · ${formatKes(total)}`;
        basketBar.classList.add('visible');
      } else {
        basketBar.classList.remove('visible');
      }
    }

    if (basketListEl && basketTotalEl) {
      if (items.length === 0) {
        basketListEl.innerHTML = `<p class="card-text">${i18n.empty || 'Your order is empty.'}</p>`;
      } else {
        basketListEl.innerHTML = '';
        items.forEach((it, idx) => {
          const itemName = (lang === 'sw' && it.nameSw) ? it.nameSw : (it.nameEn || it.name);
          const optLabel = (lang === 'sw' && it.optionSw) ? it.optionSw : (it.optionEn || it.optionLabel || '');
          const row = document.createElement('div');
          row.className = 'basket-item-row';

          const info = document.createElement('div');
          const title = document.createElement('strong');
          title.textContent = optLabel ? `${itemName} (${optLabel})` : itemName;
          const sub = document.createElement('div');
          sub.className = 'card-text';
          sub.style.margin = '0.15rem 0 0';
          sub.textContent = `${formatKes(it.priceKes)} × ${it.qty} = ${formatKes(it.priceKes * it.qty)}`;
          info.appendChild(title);
          info.appendChild(sub);

          const controls = document.createElement('div');
          controls.className = 'qty-controls';
          const minus = document.createElement('button');
          minus.type = 'button';
          minus.className = 'qty-btn';
          minus.textContent = '−';
          minus.setAttribute('aria-label', 'Decrease quantity');
          minus.addEventListener('click', () => updateQty(idx, -1));

          const qtyText = document.createElement('span');
          qtyText.textContent = String(it.qty);
          qtyText.style.minWidth = '1.4rem';
          qtyText.style.textAlign = 'center';

          const plus = document.createElement('button');
          plus.type = 'button';
          plus.className = 'qty-btn';
          plus.textContent = '+';
          plus.setAttribute('aria-label', 'Increase quantity');
          plus.addEventListener('click', () => updateQty(idx, 1));

          controls.appendChild(minus);
          controls.appendChild(qtyText);
          controls.appendChild(plus);
          row.appendChild(info);
          row.appendChild(controls);
          basketListEl.appendChild(row);
        });
      }
      basketTotalEl.textContent = formatKes(total);
      if (basketSendWaEl) {
        if (items.length === 0) {
          basketSendWaEl.setAttribute('aria-disabled', 'true');
          basketSendWaEl.style.pointerEvents = 'none';
          basketSendWaEl.style.opacity = '0.5';
          basketSendWaEl.href = '#';
        } else {
          basketSendWaEl.removeAttribute('aria-disabled');
          basketSendWaEl.style.pointerEvents = 'auto';
          basketSendWaEl.style.opacity = '1';
          basketSendWaEl.href = buildWhatsAppOrderUrl(items, basketNotesEl ? basketNotesEl.value : '');
        }
      }
    }
  }

  function updateQty(index, delta) {
    const items = loadBasket();
    if (!items[index]) return;
    items[index].qty += delta;
    if (items[index].qty <= 0) {
      items.splice(index, 1);
    }
    saveBasket(items);
    renderBasket();
  }

  function addItemToBasket(payload) {
    const items = loadBasket();
    const key = `${payload.id}::${payload.optionIndex ?? 'base'}`;
    const existing = items.find((it) => it.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      items.push({
        key,
        id: payload.id,
        nameEn: payload.nameEn,
        nameSw: payload.nameSw,
        optionEn: payload.optionEn || '',
        optionSw: payload.optionSw || '',
        priceKes: Number(payload.priceKes) || 0,
        qty: 1
      });
    }
    saveBasket(items);
    renderBasket();
    showToast(i18n.addedFeedback || 'Added to order');
  }

  if (basketNotesEl) {
    basketNotesEl.addEventListener('input', renderBasket);
  }
  if (basketClearBtn) {
    basketClearBtn.addEventListener('click', () => {
      saveBasket([]);
      renderBasket();
    });
  }
  if (openBasketBtn && basketModal) {
    openBasketBtn.addEventListener('click', () => {
      renderBasket();
      openModal(basketModal);
    });
  }

  // Modal helpers
  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    const closeBtn = modal.querySelector('[data-close-modal]');
    if (closeBtn) closeBtn.focus();
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    if (e.target.matches('[data-close-modal]') || e.target.classList.contains('modal-backdrop')) {
      closeAllModals();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });

  // Menu item modal & quick-add handling
  const menuModal = document.getElementById('menu-item-modal');
  const menuModalImg = document.getElementById('modal-item-img');
  const menuModalBadges = document.getElementById('modal-item-badges');
  const menuModalTitle = document.getElementById('modal-item-title');
  const menuModalDesc = document.getElementById('modal-item-desc');
  const menuModalDetails = document.getElementById('modal-item-details');
  const menuModalPortion = document.getElementById('modal-item-portion');
  const menuModalOptionsWrap = document.getElementById('modal-item-options-wrap');
  const menuModalOptions = document.getElementById('modal-item-options');
  const menuModalPrice = document.getElementById('modal-item-price');
  const menuModalAddBtn = document.getElementById('modal-item-add-btn');

  let currentModalItem = null;
  let selectedOptionIndex = 0;

  function openMenuItemModal(itemData) {
    if (!menuModal || !itemData) return;
    currentModalItem = itemData;
    selectedOptionIndex = 0;

    if (menuModalImg) {
      if (itemData.imageUrl) {
        menuModalImg.src = itemData.imageUrl;
        menuModalImg.alt = itemData.name;
        menuModalImg.parentElement.style.display = 'block';
      } else {
        menuModalImg.parentElement.style.display = 'none';
      }
    }

    if (menuModalTitle) menuModalTitle.textContent = itemData.name;
    if (menuModalDesc) menuModalDesc.textContent = itemData.shortDesc || '';
    if (menuModalDetails) {
      menuModalDetails.textContent = itemData.details || '';
      menuModalDetails.parentElement.style.display = itemData.details ? 'block' : 'none';
    }
    if (menuModalPortion) {
      menuModalPortion.textContent = itemData.portion || '';
      menuModalPortion.parentElement.style.display = itemData.portion ? 'block' : 'none';
    }

    if (menuModalBadges) {
      menuModalBadges.innerHTML = '';
      if (itemData.badgeLabel) {
        const b = document.createElement('span');
        b.className = 'pill pill-gold';
        b.textContent = itemData.badgeLabel;
        menuModalBadges.appendChild(b);
      }
      const status = document.createElement('span');
      status.className = itemData.available ? 'pill pill-available' : 'pill pill-soldout';
      status.textContent = itemData.available ? (i18n.available || 'Available') : (i18n.soldOut || 'Sold out');
      menuModalBadges.appendChild(status);
      (itemData.tagLabels || []).forEach((tLabel) => {
        const tg = document.createElement('span');
        tg.className = 'pill pill-tag';
        tg.textContent = tLabel;
        menuModalBadges.appendChild(tg);
      });
    }

    if (menuModalOptions && menuModalOptionsWrap) {
      menuModalOptions.innerHTML = '';
      if (itemData.options && itemData.options.length > 0) {
        menuModalOptionsWrap.style.display = 'block';
        itemData.options.forEach((opt, idx) => {
          const label = document.createElement('label');
          label.style.display = 'flex';
          label.style.alignItems = 'center';
          label.style.justifyContent = 'space-between';
          label.style.padding = '0.55rem 0.75rem';
          label.style.border = '1px solid var(--border)';
          label.style.borderRadius = '8px';
          label.style.marginBottom = '0.45rem';
          label.style.cursor = 'pointer';

          const left = document.createElement('span');
          left.style.display = 'inline-flex';
          left.style.alignItems = 'center';
          left.style.gap = '0.5rem';

          const radio = document.createElement('input');
          radio.type = 'radio';
          radio.name = 'modal-item-opt';
          radio.checked = idx === 0;
          radio.addEventListener('change', () => {
            selectedOptionIndex = idx;
            if (menuModalPrice) menuModalPrice.textContent = formatKes(opt.priceKes);
          });

          const text = document.createElement('span');
          text.textContent = opt.label;
          left.appendChild(radio);
          left.appendChild(text);

          const price = document.createElement('strong');
          price.textContent = formatKes(opt.priceKes);

          label.appendChild(left);
          label.appendChild(price);
          menuModalOptions.appendChild(label);
        });
        if (menuModalPrice) menuModalPrice.textContent = formatKes(itemData.options[0].priceKes);
      } else {
        menuModalOptionsWrap.style.display = 'none';
        if (menuModalPrice) menuModalPrice.textContent = formatKes(itemData.priceKes);
      }
    }

    if (menuModalAddBtn) {
      menuModalAddBtn.disabled = !itemData.available;
    }

    openModal(menuModal);
  }

  if (menuModalAddBtn) {
    menuModalAddBtn.addEventListener('click', () => {
      if (!currentModalItem || !currentModalItem.available) return;
      const opt = currentModalItem.options && currentModalItem.options[selectedOptionIndex];
      addItemToBasket({
        id: currentModalItem.id,
        nameEn: currentModalItem.nameEn,
        nameSw: currentModalItem.nameSw,
        optionIndex: opt ? selectedOptionIndex : 'base',
        optionEn: opt ? opt.labelEn : '',
        optionSw: opt ? opt.labelSw : '',
        priceKes: opt ? opt.priceKes : currentModalItem.priceKes
      });
      closeAllModals();
    });
  }

  // Card clicks & quick-add buttons
  document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('[data-add-item]');
    if (addBtn) {
      e.stopPropagation();
      if (addBtn.disabled) return;
      const card = addBtn.closest('[data-item-json]');
      if (!card) return;
      const itemData = JSON.parse(card.getAttribute('data-item-json'));
      if (!itemData.available) return;

      const inlineSelect = card.querySelector('.option-inline-select');
      if (inlineSelect && itemData.options && itemData.options.length > 0) {
        const idx = Number(inlineSelect.value) || 0;
        const opt = itemData.options[idx];
        addItemToBasket({
          id: itemData.id,
          nameEn: itemData.nameEn,
          nameSw: itemData.nameSw,
          optionIndex: idx,
          optionEn: opt.labelEn,
          optionSw: opt.labelSw,
          priceKes: opt.priceKes
        });
      } else if (itemData.options && itemData.options.length > 0) {
        openMenuItemModal(itemData);
      } else {
        addItemToBasket({
          id: itemData.id,
          nameEn: itemData.nameEn,
          nameSw: itemData.nameSw,
          optionIndex: 'base',
          priceKes: itemData.priceKes
        });
      }
      return;
    }

    const cardTrigger = e.target.closest('[data-open-item-modal]');
    if (cardTrigger && !e.target.closest('select') && !e.target.closest('button')) {
      const itemData = JSON.parse(cardTrigger.getAttribute('data-item-json'));
      openMenuItemModal(itemData);
    }
  });

  // Menu search & dietary filtering
  const menuSearch = document.getElementById('menu-search');
  const filterChips = document.querySelectorAll('[data-diet-filter]');
  const emptyNotice = document.getElementById('menu-empty-notice');
  const resetFilterBtn = document.getElementById('menu-reset-filters');
  let activeDiet = 'all';

  function applyMenuFilters() {
    if (!menuSearch && filterChips.length === 0) return;
    const query = (menuSearch ? menuSearch.value : '').trim().toLowerCase();
    let totalVisible = 0;

    document.querySelectorAll('.menu-category-block').forEach((section) => {
      let sectionVisible = 0;
      section.querySelectorAll('[data-item-json]').forEach((card) => {
        const searchText = (card.getAttribute('data-search') || '').toLowerCase();
        const tags = (card.getAttribute('data-tags') || '').split(',').filter(Boolean);
        const matchesQuery = !query || searchText.includes(query);
        const matchesDiet = activeDiet === 'all' || tags.includes(activeDiet);
        const show = matchesQuery && matchesDiet;
        card.style.display = show ? '' : 'none';
        if (show) {
          sectionVisible += 1;
          totalVisible += 1;
        }
      });
      section.style.display = sectionVisible > 0 ? '' : 'none';
    });

    if (emptyNotice) {
      emptyNotice.style.display = totalVisible === 0 ? 'block' : 'none';
    }
  }

  if (menuSearch) {
    menuSearch.addEventListener('input', applyMenuFilters);
  }
  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      filterChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      activeDiet = chip.getAttribute('data-diet-filter') || 'all';
      applyMenuFilters();
    });
  });
  if (resetFilterBtn) {
    resetFilterBtn.addEventListener('click', () => {
      if (menuSearch) menuSearch.value = '';
      activeDiet = 'all';
      filterChips.forEach((c) => c.classList.toggle('active', c.getAttribute('data-diet-filter') === 'all'));
      applyMenuFilters();
    });
  }

  // Gallery filter + Lightbox
  const galleryChips = document.querySelectorAll('[data-gallery-filter]');
  const galleryItems = Array.from(document.querySelectorAll('.gallery-item'));
  galleryChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      galleryChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      const cat = chip.getAttribute('data-gallery-filter');
      galleryItems.forEach((item) => {
        const show = cat === 'all' || item.getAttribute('data-category') === cat;
        item.style.display = show ? '' : 'none';
      });
    });
  });

  const lightbox = document.getElementById('gallery-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  let lightboxIndex = 0;

  function visibleGalleryList() {
    return galleryItems.filter((el) => el.style.display !== 'none');
  }

  function showLightboxAt(idx) {
    const list = visibleGalleryList();
    if (!list.length || !lightbox || !lightboxImg) return;
    lightboxIndex = (idx + list.length) % list.length;
    const item = list[lightboxIndex];
    lightboxImg.src = item.getAttribute('data-full') || '';
    lightboxImg.alt = item.getAttribute('data-alt') || '';
    if (lightboxCaption) {
      lightboxCaption.textContent = item.getAttribute('data-caption') || '';
    }
    openModal(lightbox);
  }

  galleryItems.forEach((item) => {
    item.addEventListener('click', () => {
      const list = visibleGalleryList();
      const idx = list.indexOf(item);
      showLightboxAt(idx >= 0 ? idx : 0);
    });
  });

  if (lightboxPrev) lightboxPrev.addEventListener('click', () => showLightboxAt(lightboxIndex - 1));
  if (lightboxNext) lightboxNext.addEventListener('click', () => showLightboxAt(lightboxIndex + 1));

  // Events past toggle
  const togglePastBtn = document.getElementById('toggle-past-events');
  const pastList = document.getElementById('past-events-list');
  if (togglePastBtn && pastList) {
    togglePastBtn.addEventListener('click', () => {
      const hidden = pastList.style.display === 'none';
      pastList.style.display = hidden ? 'grid' : 'none';
      togglePastBtn.textContent = hidden
        ? togglePastBtn.getAttribute('data-hide-label')
        : togglePastBtn.getAttribute('data-show-label');
    });
  }

  // Room enquiry pre-selection buttons
  const roomSelect = document.getElementById('room-enquiry-select');
  const roomFormAnchor = document.getElementById('room-enquiry-form');
  document.querySelectorAll('[data-enquire-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const roomId = btn.getAttribute('data-enquire-room');
      if (roomSelect && roomId) {
        roomSelect.value = roomId;
      }
      if (roomFormAnchor) {
        roomFormAnchor.scrollIntoView({ behavior: 'smooth' });
        const nameInput = roomFormAnchor.querySelector('input[name="name"]');
        if (nameInput) setTimeout(() => nameInput.focus(), 250);
      }
    });
  });

  renderBasket();
})();
