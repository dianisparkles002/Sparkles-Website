(function () {
  const csrfMeta = document.querySelector('meta[name="csrf-token"]');
  const csrfToken = csrfMeta ? csrfMeta.getAttribute('content') : '';

  // Delete confirmation dialog
  const confirmModal = document.getElementById('confirm-delete-modal');
  const confirmMessage = document.getElementById('confirm-delete-message');
  const confirmYesBtn = document.getElementById('confirm-delete-yes');
  const confirmCancelBtn = document.getElementById('confirm-delete-cancel');
  let pendingForm = null;

  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (form.matches('[data-confirm]')) {
      if (form.dataset.confirmed === 'true') {
        return;
      }
      e.preventDefault();
      pendingForm = form;
      if (confirmMessage) {
        confirmMessage.textContent = form.getAttribute('data-confirm') || 'Are you sure you want to delete this item?';
      }
      if (confirmModal) {
        confirmModal.classList.add('open');
        if (confirmCancelBtn) confirmCancelBtn.focus();
      }
    }
  });

  if (confirmYesBtn) {
    confirmYesBtn.addEventListener('click', () => {
      if (pendingForm) {
        pendingForm.dataset.confirmed = 'true';
        pendingForm.submit();
      }
    });
  }
  if (confirmCancelBtn && confirmModal) {
    confirmCancelBtn.addEventListener('click', () => {
      confirmModal.classList.remove('open');
      pendingForm = null;
    });
  }

  // Live file input image preview
  document.addEventListener('change', (e) => {
    const input = e.target;
    if (!input.matches('[data-preview-target]')) return;
    const targetId = input.getAttribute('data-preview-target');
    const img = document.getElementById(targetId);
    if (!img || !input.files || !input.files[0]) return;
    const reader = new FileReader();
    reader.onload = () => {
      img.src = reader.result;
      img.style.display = 'block';
    };
    reader.readAsDataURL(input.files[0]);
  });

  // Menu Item Quick Edit (Price + Availability)
  document.addEventListener('click', async (e) => {
    const toggleBtn = e.target.closest('[data-quick-toggle-available]');
    if (toggleBtn) {
      const id = toggleBtn.getAttribute('data-id');
      const nextVal = toggleBtn.getAttribute('data-next') === '1' ? 1 : 0;
      const res = await fetch(`/admin/menu/items/${id}/quick`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-Token': csrfToken
        },
        body: JSON.stringify({ available: nextVal })
      });
      if (res.ok) {
        window.location.reload();
      }
      return;
    }

    const savePriceBtn = e.target.closest('[data-quick-save-price]');
    if (savePriceBtn) {
      const id = savePriceBtn.getAttribute('data-id');
      const input = document.getElementById(`quick-price-${id}`);
      if (!input) return;
      const res = await fetch(`/admin/menu/items/${id}/quick`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-Token': csrfToken
        },
        body: JSON.stringify({ price_kes: Number(input.value) || 0 })
      });
      if (res.ok) {
        savePriceBtn.textContent = 'Saved';
        setTimeout(() => { savePriceBtn.textContent = 'Save price'; }, 1400);
      }
    }
  });

  // Menu Item dynamic Size/Price option rows
  const optionsContainer = document.getElementById('item-options-container');
  const addOptionBtn = document.getElementById('add-item-option-btn');
  if (optionsContainer && addOptionBtn) {
    addOptionBtn.addEventListener('click', () => {
      const row = document.createElement('div');
      row.className = 'item-row option-edit-row';
      row.innerHTML = `
        <div style="flex:1;min-width:140px;" class="field">
          <label>Option name (English)</label>
          <input type="text" name="opt_label_en[]" placeholder="e.g. Double / Large">
        </div>
        <div style="flex:1;min-width:140px;" class="field">
          <label>Option name (Kiswahili)</label>
          <input type="text" name="opt_label_sw[]" placeholder="e.g. Kubwa">
        </div>
        <div style="width:130px;" class="field">
          <label>Price (KES)</label>
          <input type="number" name="opt_price_kes[]" min="0" value="0">
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-remove-option>Remove</button>
      `;
      optionsContainer.appendChild(row);
    });

    optionsContainer.addEventListener('click', (e) => {
      if (e.target.matches('[data-remove-option]')) {
        const row = e.target.closest('.option-edit-row');
        if (row) row.remove();
      }
    });
  }

  // Drag-and-drop & Up/Down reordering for lists with [data-reorder-endpoint]
  document.querySelectorAll('[data-reorder-list]').forEach((listEl) => {
    const endpoint = listEl.getAttribute('data-reorder-endpoint');
    let draggedEl = null;

    async function persistOrder() {
      const ids = Array.from(listEl.querySelectorAll('[data-sort-id]')).map((el) => Number(el.getAttribute('data-sort-id')));
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-Token': csrfToken
        },
        body: JSON.stringify({ ids })
      });
    }

    listEl.addEventListener('dragstart', (e) => {
      const row = e.target.closest('[data-sort-id]');
      if (!row) return;
      draggedEl = row;
      row.classList.add('dragging');
    });

    listEl.addEventListener('dragend', async () => {
      if (draggedEl) {
        draggedEl.classList.remove('dragging');
        draggedEl = null;
        await persistOrder();
      }
    });

    listEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      const targetRow = e.target.closest('[data-sort-id]');
      if (!draggedEl || !targetRow || targetRow === draggedEl) return;
      const rect = targetRow.getBoundingClientRect();
      const after = e.clientY > rect.top + rect.height / 2;
      if (after) {
        targetRow.after(draggedEl);
      } else {
        targetRow.before(draggedEl);
      }
    });

    listEl.addEventListener('click', async (e) => {
      const moveBtn = e.target.closest('[data-move]');
      if (!moveBtn) return;
      const row = moveBtn.closest('[data-sort-id]');
      if (!row) return;
      const dir = moveBtn.getAttribute('data-move');
      if (dir === 'up' && row.previousElementSibling && row.previousElementSibling.hasAttribute('data-sort-id')) {
        row.previousElementSibling.before(row);
        await persistOrder();
      } else if (dir === 'down' && row.nextElementSibling && row.nextElementSibling.hasAttribute('data-sort-id')) {
        row.nextElementSibling.after(row);
        await persistOrder();
      }
    });
  });

  // Multi-image upload with XHR progress indicator
  document.querySelectorAll('form[data-progress-upload]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      const fileInput = form.querySelector('input[type="file"]');
      if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        return;
      }
      e.preventDefault();
      const wrap = form.querySelector('.progress-wrap');
      const fill = form.querySelector('.progress-bar-fill');
      const statusText = form.querySelector('.progress-status');
      const submitBtn = form.querySelector('button[type="submit"]');

      if (wrap) wrap.classList.add('active');
      if (submitBtn) submitBtn.disabled = true;

      const xhr = new XMLHttpRequest();
      xhr.open('POST', form.action, true);
      xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');

      xhr.upload.addEventListener('progress', (evt) => {
        if (evt.lengthComputable && fill) {
          const pct = Math.round((evt.loaded / evt.total) * 100);
          fill.style.width = `${pct}%`;
          if (statusText) statusText.textContent = pct < 100 ? `Uploading… ${pct}%` : 'Optimising images…';
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 400) {
          try {
            const data = JSON.parse(xhr.responseText);
            if (data.redirect) {
              window.location.href = data.redirect;
              return;
            }
          } catch {
            // fallback reload
          }
          window.location.reload();
        } else {
          alert(xhr.responseText || 'Upload failed. Please check image type and size.');
          if (submitBtn) submitBtn.disabled = false;
        }
      });

      xhr.addEventListener('error', () => {
        alert('Upload error. Please check your connection and try again.');
        if (submitBtn) submitBtn.disabled = false;
      });

      xhr.send(new FormData(form));
    });
  });
})();
