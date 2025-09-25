(function () {
  function el(tag, attrs = {}, ...children) {
    const e = document.createElement(tag);
    for (const k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    children.forEach(c => { if (typeof c === 'string') e.appendChild(document.createTextNode(c)); else if (c) e.appendChild(c); });
    return e;
  }
  function showToast(msg, timeout = 4000) {
    const t = el('div', { class: 'toast' }, msg);
    document.body.appendChild(t);
    setTimeout(() => t.remove(), timeout);
  }
  const savedColor = localStorage.getItem('siteColor');
  if (savedColor) document.documentElement.style.setProperty('--accent', savedColor);
  function addColorPicker() {
    const container = el('div', { class: 'color-picker-container' });
    const label = el('label', {}, 'اختر لون واجهة الموقع: ');
    const input = el('input', { type: 'color', id: 'siteColorPicker', value: savedColor || '#007bff' });
    input.addEventListener('input', e => {
      const v = e.target.value;
      document.documentElement.style.setProperty('--accent', v);
      localStorage.setItem('siteColor', v);
    });
    container.appendChild(label);
    container.appendChild(input);
    document.body.insertBefore(container, document.body.firstChild);
    const style = document.createElement('style');
    style.textContent = `
      :root{ --accent: ${savedColor || '#007bff'}; }
      .color-picker-container{ padding:10px; text-align:right; background:#f7f7f7; border-bottom:1px solid #ddd; }
      .toast { white-space: pre-line; position: fixed; left: 50%; transform: translateX(-50%); bottom: 20px; background: var(--accent); color: white; padding:10px 14px; border-radius:6px; box-shadow:0 4px 12px rgba(0,0,0,0.15); z-index:9999; }
      .truck-suggestions { margin: 12px 0; padding:10px; border:1px dashed #ccc; }
      .truck-list { list-style:none; padding:0; margin:8px 0; }
      .truck-list li { padding:6px 8px; border-bottom:1px solid #eee; display:flex; justify-content:space-between; }
      .btn { padding:6px 8px; border-radius:6px; border: none; cursor:pointer; background: var(--accent); color:white; }
    `;
    document.head.appendChild(style);
  }
  function enhanceForms() {
    const countryOptions = [
      { code: 'YE', name: 'اليمن' },
      { code: 'SA', name: 'السعودية' },
      { code: 'OM', name: 'عمان' },
      { code: 'AE', name: 'الإمارات' },
      { code: 'EG', name: 'مصر' },
      { code: 'SY', name: 'سوريا' },
    ];
    document.querySelectorAll('form').forEach(form => {
      if (form.querySelector('select[name="country"]')) return;
      const sel = el('select', { name: 'country', required: true });
      countryOptions.forEach(o => {
        const op = document.createElement('option'); op.value = o.code; op.textContent = o.name; sel.appendChild(op);
      });
      const wrapper = el('div', { style: 'margin:8px 0;' });
      wrapper.appendChild(el('label', {}, 'البلد: '));
      wrapper.appendChild(sel);
      const btn = form.querySelector('button[type="submit"], input[type="submit"]');
      if (btn) form.insertBefore(wrapper, btn); else form.appendChild(wrapper);

      form.addEventListener('submit', e => {
        e.preventDefault();
        const invalid = Array.from(form.querySelectorAll('[required]')).some(inp => !inp.value.trim());
        if (invalid) {
          showToast('⚠️ يرجى تعبئة جميع الحقول المطلوبة');
          return;
        }
        const countryName = sel.options[sel.selectedIndex].text;
        const path = location.pathname.toLowerCase();
        if (path.includes('up') || form.querySelector('input[name="username"]')) {
          showToast('✅ تم إنشاء/تسجيل الدخول بنجاح — البلد: ' + countryName);
        } else {
          showToast('🚚 شكراً لشرائك! سيتم مراجعة طلبك — البلد: ' + countryName);
        }
        form.reset();
      });
    });
  }

  function truckSuggestions() {
    const container = el('div', { class: 'truck-suggestions' });
    const title = el('h3', {}, 'اقتراح الشاحناة التي تطمح ان نوفره لك');
    const input = el('input', { type: 'text', placeholder: 'اسم الشاحنة المقترحة...' });
    const addBtn = el('button', { class: 'btn' }, 'أضف شاحنة');
    const list = el('ul', { class: 'truck-list' });
    const recommendBtn = el('button', { class: 'btn' }, 'اختر الأفضل تلقائياً');

    addBtn.addEventListener('click', () => {
      const v = input.value.trim();
      if (!v) { showToast('⚠️ ادخل اسم الشاحنة أولاً'); return; }
      const items = JSON.parse(localStorage.getItem('trucks') || '[]');
      items.push({ name: v, added: Date.now() });
      localStorage.setItem('trucks', JSON.stringify(items));
      input.value = '';
      renderList();
      showToast('تمت إضافة الشاحنة');
    });

    recommendBtn.addEventListener('click', () => {
      const items = JSON.parse(localStorage.getItem('trucks') || '[]');
      if (items.length === 0) { showToast('لا توجد شاحنات مقترحة'); return; }
      items.sort((a, b) => b.added - a.added);
      const best = items[0];
      showToast('🚛 الشاحنة الموصى بها: ' + best.name);
    });

    function renderList() {
      list.innerHTML = '';
      const items = JSON.parse(localStorage.getItem('trucks') || '[]');
      items.forEach((it, i) => {
        const li = el('li', {}, it.name);
        const del = el('button', { class: 'btn' }, 'حذف');
        del.addEventListener('click', () => {
          items.splice(i, 1);
          localStorage.setItem('trucks', JSON.stringify(items));
          renderList();
        });
        li.appendChild(del);
        list.appendChild(li);
      });
    }

    container.appendChild(title);
    const row = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;' });
    row.appendChild(input); row.appendChild(addBtn); row.appendChild(recommendBtn);
    container.appendChild(row);
    container.appendChild(list);

    const footer = document.querySelector('footer');
    if (footer) footer.parentNode.insertBefore(container, footer);
    else document.body.appendChild(container);

    renderList();
  }

  function enhanceTrucks() {
    document.querySelectorAll('.truck img').forEach(img => {
      img.addEventListener('click', () => {
        const details = img.parentElement.querySelector('p')?.innerText || '';
        showToast('🚚 ننصحك بشراء هذه الشاحنة:\n' + details, 6000);
      });
    });
  }

  function init() {
    addColorPicker();
    enhanceForms();
    truckSuggestions();
    enhanceTrucks();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();