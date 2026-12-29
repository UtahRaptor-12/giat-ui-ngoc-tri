// Mục 4: Dynamic Service Catalog & Flexible Kg/Unit Pricing Engine

export const DEFAULT_SERVICE_CATALOG = [
  { id: 'svc_quanao', name: 'Quần áo', price: 20000, unit: 'kg', pricingMode: 'kg', icon: 'shirt', color: 'sky', builtIn: true },
  { id: 'svc_men', name: 'Mền', price: 45000, unit: 'món', pricingMode: 'qty', icon: 'layers', color: 'indigo', builtIn: true },
  { id: 'svc_gagoi', name: 'Ga gối', price: 35000, unit: 'bộ', pricingMode: 'qty', icon: 'bed-double', color: 'teal', builtIn: true },
  { id: 'svc_mung', name: 'Mùng', price: 25000, unit: 'món', pricingMode: 'qty', icon: 'wind', color: 'amber', builtIn: true }
];

export const SERVICE_COLOR_CLASSES = {
  sky: { iconBg: 'bg-sky-100 text-sky-700', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  indigo: { iconBg: 'bg-indigo-100 text-indigo-700', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  teal: { iconBg: 'bg-teal-100 text-teal-700', badge: 'bg-teal-50 text-teal-700 border-teal-200' },
  amber: { iconBg: 'bg-amber-100 text-amber-700', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  emerald: { iconBg: 'bg-emerald-100 text-emerald-700', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rose: { iconBg: 'bg-rose-100 text-rose-700', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  violet: { iconBg: 'bg-violet-100 text-violet-700', badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  orange: { iconBg: 'bg-orange-100 text-orange-700', badge: 'bg-orange-50 text-orange-700 border-orange-200' }
};

export const SERVICE_PRESET_SUGGESTIONS = [
  { name: 'Giặt hấp Vest', price: 60000, unit: 'bộ', pricingMode: 'qty', icon: 'briefcase', color: 'violet' },
  { name: 'Giặt Giày', price: 40000, unit: 'đôi', pricingMode: 'qty', icon: 'footprints', color: 'emerald' },
  { name: 'Rèm cửa', price: 30000, unit: 'kg', pricingMode: 'kg', icon: 'blinds', color: 'orange' },
  { name: 'Giặt sấy nhanh', price: 25000, unit: 'kg', pricingMode: 'kg', icon: 'zap', color: 'rose' },
  { name: 'Gấu bông', price: 35000, unit: 'con', pricingMode: 'qty', icon: 'heart', color: 'rose' }
];

export function normalizeServiceCatalog(rawCatalog, legacyPrices) {
  const prices = legacyPrices && typeof legacyPrices === 'object' ? legacyPrices : {};
  const list = Array.isArray(rawCatalog) && rawCatalog.length
    ? rawCatalog.map(s => ({ ...s }))
    : DEFAULT_SERVICE_CATALOG.map(s => ({
        ...s,
        price: prices[s.name] !== undefined ? Math.max(0, Number(prices[s.name]) || 0) : s.price
      }));

  // Guarantee built-in 4 items exist for backward compatibility
  const seen = new Set(list.map(s => String(s && s.name || '').trim().toLowerCase()));
  DEFAULT_SERVICE_CATALOG.forEach(def => {
    if (!seen.has(def.name.toLowerCase())) {
      list.push({
        ...def,
        price: prices[def.name] !== undefined ? Math.max(0, Number(prices[def.name]) || 0) : def.price
      });
      seen.add(def.name.toLowerCase());
    }
  });

  return list
    .filter(s => s && String(s.name || '').trim())
    .map((s, idx) => {
      const name = String(s.name).trim();
      const isClothes = name === 'Quần áo';
      const pricingMode = isClothes ? 'kg' : (s.pricingMode === 'kg' ? 'kg' : 'qty');
      return {
        id: s.id || `svc_${idx}_${name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        name,
        price: Math.max(0, Math.round(Number(s.price) || 0)),
        unit: pricingMode === 'kg' ? 'kg' : (String(s.unit || 'món').trim() || 'món'),
        pricingMode,
        icon: String(s.icon || 'sparkles').trim(),
        color: SERVICE_COLOR_CLASSES[s.color] ? s.color : 'sky',
        builtIn: Boolean(s.builtIn || DEFAULT_SERVICE_CATALOG.some(d => d.name === name))
      };
    });
}

export function buildPricesMapFromCatalog(catalog) {
  const map = {};
  (Array.isArray(catalog) ? catalog : DEFAULT_SERVICE_CATALOG).forEach(s => {
    if (s && s.name) map[s.name] = Math.max(0, Math.round(Number(s.price) || 0));
  });
  return map;
}

export function getServiceByName(name, catalog) {
  const list = Array.isArray(catalog) && catalog.length ? catalog : DEFAULT_SERVICE_CATALOG;
  return list.find(s => s.name === name) || null;
}

export function isKgService(name, catalog) {
  if (name === 'Quần áo') return true;
  const svc = getServiceByName(name, catalog);
  return Boolean(svc && svc.pricingMode === 'kg');
}

export function getAllServiceNames(catalog, order = null) {
  const list = Array.isArray(catalog) && catalog.length ? catalog : DEFAULT_SERVICE_CATALOG;
  const names = list.map(s => s.name);
  const seen = new Set(names);
  if (order && order.items && typeof order.items === 'object') {
    Object.keys(order.items).forEach(k => {
      if (k && !seen.has(k) && Number(order.items[k]) > 0) {
        names.push(k);
        seen.add(k);
      }
    });
  }
  return names;
}

export function getOrderServiceWeight(order, serviceName) {
  if (!order) return 0;
  if (serviceName === 'Quần áo') {
    const kg = Number(order.clothesKg);
    return Number.isFinite(kg) && kg > 0 ? Math.round(kg * 100) / 100 : 0;
  }
  const sw = order.serviceWeights && typeof order.serviceWeights === 'object' ? order.serviceWeights : {};
  const kg = Number(sw[serviceName]);
  return Number.isFinite(kg) && kg > 0 ? Math.round(kg * 100) / 100 : 0;
}

export function setOrderServiceWeight(order, serviceName, kgVal) {
  if (!order) return;
  const clean = Number.isFinite(kgVal) && kgVal > 0 ? Math.round(kgVal * 100) / 100 : 0;
  if (serviceName === 'Quần áo') {
    order.clothesKg = clean;
    return;
  }
  if (!order.serviceWeights || typeof order.serviceWeights !== 'object') {
    order.serviceWeights = {};
  }
  if (clean > 0) order.serviceWeights[serviceName] = clean;
  else delete order.serviceWeights[serviceName];
}

export function formatServiceOrderItemText(order, serviceName, catalog) {
  const qty = Number(order && order.items && order.items[serviceName]) || 0;
  if (qty <= 0) return '';
  if (isKgService(serviceName, catalog)) {
    const kg = getOrderServiceWeight(order, serviceName);
    return kg > 0 ? `${serviceName} (${kg} kg • ${qty} tem)` : `${serviceName} (${qty} tem • chờ cân kg)`;
  }
  return `${serviceName} ×${qty}`;
}

export function calculatePriceBreakdown(order, catalog, legacyPrices) {
  if (!order || !order.items) {
    return { total: 0, lines: [], hasClothes: false, hasKgService: false, kgServices: [], clothesKg: 0, missingKg: false };
  }
  const list = normalizeServiceCatalog(catalog, legacyPrices);
  const prices = { ...(legacyPrices || {}), ...buildPricesMapFromCatalog(list) };
  const allNames = getAllServiceNames(list, order);
  const lines = [];
  const kgServices = [];
  let total = 0;

  allNames.forEach(k => {
    const qty = Number(order.items[k]) || 0;
    if (qty <= 0) return;
    const svc = getServiceByName(k, list);
    const unitPrice = Number(svc ? svc.price : prices[k]) || 0;
    if (isKgService(k, list)) {
      const kg = getOrderServiceWeight(order, k);
      const subtotal = Math.round(kg * unitPrice);
      total += subtotal;
      const line = { name: k, isKg: true, qty: kg, temQty: qty, unit: 'kg', unitPrice, subtotal, pendingKg: kg <= 0 };
      lines.push(line);
      kgServices.push(line);
    } else {
      const subtotal = qty * unitPrice;
      total += subtotal;
      lines.push({ name: k, isKg: false, qty, temQty: qty, unit: (svc && svc.unit) || 'món', unitPrice, subtotal, pendingKg: false });
    }
  });

  const clothesLine = kgServices.find(l => l.name === 'Quần áo');
  const clothesKg = clothesLine ? clothesLine.qty : getOrderServiceWeight(order, 'Quần áo');
  const missingKg = kgServices.some(l => l.pendingKg);

  return {
    total,
    lines,
    hasClothes: Boolean(clothesLine),
    hasKgService: kgServices.length > 0,
    kgServices,
    clothesKg,
    missingKg
  };
}

export function renderReceiveServiceGridHtml(catalog, autoPrice, currentQtys = {}, currentWeights = {}, escapeHtml = s => String(s || '')) {
  const list = Array.isArray(catalog) && catalog.length ? catalog : DEFAULT_SERVICE_CATALOG;
  return list.map(svc => {
    const val = Math.max(0, parseInt(currentQtys[svc.name], 10) || (svc.name === 'Quần áo' && Object.keys(currentQtys).length === 0 ? 1 : 0));
    const kgVal = Number(currentWeights[svc.name]) > 0 ? String(currentWeights[svc.name]) : '';
    const palette = SERVICE_COLOR_CLASSES[svc.color] || SERVICE_COLOR_CLASSES.sky;
    const activeCls = val > 0 ? 'border-2 border-sky-500 bg-sky-50/40' : 'border border-slate-200 bg-white';
    const isKg = svc.pricingMode === 'kg';
    const priceLabel = `${Math.round((Number(svc.price) || 0) / 1000)}k/${escapeHtml(svc.unit || (isKg ? 'kg' : 'món'))}`;
    const safeName = escapeHtml(svc.name);

    return `
      <div class="item-counter-card p-2.5 sm:p-3.5 rounded-2xl ${activeCls} transition-all" data-item-key="${safeName}">
        <div class="flex items-center gap-2 mb-2.5">
          <div class="w-9 h-9 rounded-xl ${palette.iconBg} flex items-center justify-center shrink-0">
            <i data-lucide="${escapeHtml(svc.icon || 'sparkles')}" class="w-4 h-4"></i>
          </div>
          <div class="min-w-0 flex-1">
            <span class="font-bold text-sm text-slate-900 block truncate">${safeName}</span>
            ${isKg ? `<span class="text-[10px] text-sky-700 font-semibold block truncate">Tính theo kg • ${priceLabel}</span>` : ''}
            <span class="item-unit-price ${autoPrice && !isKg ? '' : 'hidden'} text-[11px] text-slate-500 font-medium" data-price-key="${safeName}">${priceLabel}</span>
          </div>
        </div>
        <div class="flex items-center justify-between gap-2">
          <button type="button" class="qty-minus w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-700 font-bold text-lg shadow-2xs" data-key="${safeName}">−</button>
          <input type="number" min="0" max="99" value="${val}" class="qty-input flex-1 min-w-0 w-10 text-center font-extrabold text-base sm:text-lg bg-transparent outline-none text-slate-900" data-key="${safeName}" title="Số lượng tem ${safeName}" />
          <button type="button" class="qty-plus w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-95 flex items-center justify-center text-white font-bold text-lg shadow-2xs" data-key="${safeName}">+</button>
        </div>
        ${isKg ? `
          <div class="mt-2 pt-2 border-t border-slate-200/70 flex items-center justify-between gap-1.5">
            <span class="text-[10px] font-bold text-slate-500 whitespace-nowrap">⚖️ Cân ngay:</span>
            <div class="flex items-center gap-1">
              <input type="number" step="0.1" min="0" inputmode="decimal" value="${escapeHtml(kgVal)}" placeholder="Sau giặt" data-kg-key="${safeName}"
                class="recv-kg-input w-20 h-7 px-2 rounded-lg border border-slate-200 focus:border-sky-500 bg-white text-right text-xs font-extrabold text-slate-800 outline-none" />
              <span class="text-[10px] font-bold text-slate-500">kg</span>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }).join('');
}
