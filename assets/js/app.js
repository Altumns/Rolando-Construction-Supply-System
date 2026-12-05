(() => {
  const showPreviewMessage = (message) => {
    let toast = document.getElementById('rcs-preview-message');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'rcs-preview-message';
      toast.className = 'preview-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.append(toast);
    }
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toast.dismissTimer);
    toast.dismissTimer = window.setTimeout(() => { toast.hidden = true; }, 3200);
  };

  document.querySelectorAll('form').forEach((form) => {
    if (form.hasAttribute('data-auth-form') || form.hasAttribute('data-backend-form') || form.hasAttribute('data-filter-form')) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      showPreviewMessage('Preview only. This action is not connected to a backend yet.');
    });
  });

  document.querySelectorAll('form[data-filter-form] select').forEach((select) => {
    select.addEventListener('change', () => select.form?.requestSubmit());
  });

  document.querySelectorAll('[data-toggle-password]').forEach((button) => {
    const input = document.getElementById(button.getAttribute('data-toggle-password'));
    if (!input) return;
    button.addEventListener('click', () => {
      const visible = input.type === 'password';
      input.type = visible ? 'text' : 'password';
      button.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
      button.setAttribute('aria-pressed', String(visible));
    });
  });

  document.querySelectorAll('[data-quantity]').forEach((control) => {
    const input = control.querySelector('input');
    control.querySelectorAll('[data-step]').forEach((button) => button.addEventListener('click', () => {
      if (!input) return;
      const next = Math.max(Number(input.min || 1), Number(input.value || 1) + Number(button.dataset.step));
      input.value = String(next);
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }));
  });

  document.querySelectorAll('[data-dismiss]').forEach((button) => button.addEventListener('click', () => {
    button.closest('[data-dismissible]')?.remove();
  }));

  document.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const label = (button.getAttribute('aria-label') || button.textContent || '').trim();
    if (/^(decrease|increase)/i.test(label)) {
      const stepper = button.parentElement;
      const value = stepper?.querySelector('input[type="number"], span:not(.material-symbols-outlined)');
      if (value) {
        const current = Number(value.value || value.textContent || 1);
        const minimum = Number(value.min || 1);
        const next = Math.max(minimum, current + (/increase/i.test(label) ? 1 : -1));
        if (value instanceof HTMLInputElement) value.value = String(next);
        else value.textContent = String(next);
      }
      return;
    }
    if (/add .*to cart|place order|complete sale|mark packed|release order|restock|save .*count|save .*password/i.test(label)) {
      showPreviewMessage('Preview only. Changes are not saved.');
    }
  });

  const posForm = document.getElementById('pos-checkout');
  if (posForm) {
    const cart = posForm.querySelector('[data-pos-cart]');
    const cashInput = posForm.querySelector('[name="cash_received"]');
    const money = (cents) => `₱${Math.floor(cents / 100).toLocaleString('en-PH')}.${String(cents % 100).padStart(2, '0')}`;
    const toCents = (value) => {
      const match = String(value || '').trim().match(/^(\d{1,11})(?:\.(\d{1,2}))?$/);
      return match ? Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0')) : 0;
    };
    const rows = () => Array.from(cart.querySelectorAll('[data-cart-row]'));
    const totals = () => {
      const subtotal = rows().reduce((sum, row) => sum + Number(row.dataset.priceCents) * Number(row.querySelector('[data-cart-quantity]').value), 0);
      const vat = Math.floor((subtotal * 12 + 50) / 100);
      return { subtotal, vat, total: subtotal + vat };
    };
    const renderTotals = () => {
      const value = totals();
      posForm.querySelector('[data-pos-subtotal]').textContent = money(value.subtotal);
      posForm.querySelector('[data-pos-vat]').textContent = money(value.vat);
      posForm.querySelector('[data-pos-total]').textContent = money(value.total);
      posForm.querySelector('[data-pos-change]').textContent = money(Math.max(0, toCents(cashInput.value) - value.total));
    };
    const emptyMessage = () => {
      if (rows().length === 0 && !cart.querySelector('[data-cart-empty]')) {
        const empty = document.createElement('p');
        empty.className = 'py-5 text-body-md text-on-surface-muted';
        empty.dataset.cartEmpty = '';
        empty.textContent = 'Your cart is empty. Select products to begin.';
        cart.append(empty);
      }
    };
    const createCartRow = (product) => {
      const row = document.createElement('div');
      row.className = 'pos-cart-row py-3 flex items-center justify-between gap-2';
      row.dataset.cartRow = '';
      row.dataset.id = product.id;
      row.dataset.priceCents = product.priceCents;
      row.dataset.stock = product.stock;
      const details = document.createElement('div');
      details.className = 'min-w-0 flex-1';
      const name = document.createElement('p');
      name.className = 'font-title text-title-md text-on-surface';
      name.textContent = product.name;
      const unitLine = document.createElement('p');
      unitLine.className = 'font-body text-label-md text-on-surface-muted';
      unitLine.append(document.createTextNode(`${money(product.priceCents)} × `));
      const quantityLabel = document.createElement('span');
      quantityLabel.dataset.quantityLabel = '';
      quantityLabel.textContent = '1';
      unitLine.append(quantityLabel, document.createTextNode(` ${product.unit}`));
      const hidden = document.createElement('input');
      hidden.type = 'hidden';
      hidden.name = `items[${product.id}]`;
      hidden.value = '1';
      hidden.dataset.cartQuantity = '';
      details.append(name, unitLine, hidden);
      const controls = document.createElement('div');
      controls.className = 'flex items-center gap-1.5 shrink-0';
      const step = (label, direction, text) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.cartStep = String(direction);
        button.setAttribute('aria-label', label);
        button.className = 'w-9 h-9 rounded border border-border-strong hover:bg-surface-subtle';
        button.textContent = text;
        return button;
      };
      const line = document.createElement('span');
      line.className = 'font-mono text-mono-md tabular-nums w-20 text-right';
      line.dataset.lineTotal = '';
      line.textContent = money(product.priceCents);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.dataset.cartRemove = '';
      remove.setAttribute('aria-label', `Remove ${product.name} from cart`);
      remove.className = 'w-9 h-9 rounded text-error hover:bg-error-container';
      remove.textContent = '×';
      controls.append(step(`Decrease ${product.name} quantity`, -1, '−'), line, step(`Increase ${product.name} quantity`, 1, '+'), remove);
      row.append(details, controls);
      return row;
    };
    const refreshRow = (row, quantity) => {
      row.querySelector('[data-cart-quantity]').value = String(quantity);
      row.querySelector('[data-quantity-label]').textContent = String(quantity);
      row.querySelector('[data-line-total]').textContent = money(Number(row.dataset.priceCents) * quantity);
    };
    document.querySelectorAll('[data-add-product]').forEach((button) => button.addEventListener('click', () => {
      const product = {
        id: button.dataset.id,
        name: button.dataset.name,
        unit: button.dataset.unit,
        priceCents: Number(button.dataset.priceCents),
        stock: Number(button.dataset.stock),
      };
      if (product.stock < 1) return showPreviewMessage('This product is out of stock.');
      cart.querySelector('[data-cart-empty]')?.remove();
      let row = cart.querySelector(`[data-cart-row][data-id="${CSS.escape(product.id)}"]`);
      if (!row) {
        row = createCartRow(product);
        cart.append(row);
      } else {
        const next = Number(row.querySelector('[data-cart-quantity]').value) + 1;
        if (next > product.stock) return showPreviewMessage(`Only ${product.stock} ${product.unit} available.`);
        refreshRow(row, next);
      }
      renderTotals();
    }));
    cart.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const row = button.closest('[data-cart-row]');
      if (!row) return;
      if (button.hasAttribute('data-cart-remove')) row.remove();
      else if (button.hasAttribute('data-cart-step')) {
        const input = row.querySelector('[data-cart-quantity]');
        const next = Number(input.value) + Number(button.dataset.cartStep);
        if (next < 1) row.remove();
        else if (next > Number(row.dataset.stock)) showPreviewMessage(`Only ${row.dataset.stock} available.`);
        else refreshRow(row, next);
      }
      emptyMessage();
      renderTotals();
    });
    posForm.querySelector('[data-pos-clear]')?.addEventListener('click', () => {
      rows().forEach((row) => row.remove());
      emptyMessage();
      cashInput.value = '';
      renderTotals();
    });
    cashInput.addEventListener('input', renderTotals);
    posForm.addEventListener('submit', (event) => {
      const value = totals();
      if (rows().length === 0) {
        event.preventDefault();
        showPreviewMessage('Add at least one product before checkout.');
      } else if (toCents(cashInput.value) < value.total) {
        event.preventDefault();
        cashInput.setCustomValidity('Cash received must cover the total due.');
        cashInput.reportValidity();
        cashInput.addEventListener('input', () => cashInput.setCustomValidity(''), { once: true });
      } else {
        posForm.querySelector('[data-pos-submit]').disabled = true;
      }
    });
    renderTotals();
  }

  document.querySelectorAll('form[data-confirm]').forEach((form) => form.addEventListener('submit', (event) => {
    if (!window.confirm(form.dataset.confirm)) event.preventDefault();
  }));
})();
