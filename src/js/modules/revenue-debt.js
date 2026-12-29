// Mục 3: Revenue Analytics (Date Range + Cash vs Transfer), Debt Tracker, Bulk Reminder & Multi-Sheet Excel

export function getPaymentMethodLabel(method) {
  return method === 'transfer' ? 'Chuyển khoản' : 'Tiền mặt';
}

export function normalizePaymentMethod(method) {
  return method === 'transfer' ? 'transfer' : 'cash';
}

export function getDateRangeBounds(rangeMode, customStart, customEnd, getTodayISO) {
  const today = getTodayISO(0);
  if (rangeMode === 'today') {
    return { startISO: today, endISO: today, label: `Hôm nay (${today})` };
  }
  if (rangeMode === '7days') {
    const start = getTodayISO(-6);
    return { startISO: start, endISO: today, label: `7 ngày (${start} → ${today})` };
  }
  if (rangeMode === 'week') {
    const now = new Date();
    const day = now.getDay(); // 0=Sun..6=Sat
    const diffToMon = day === 0 ? -6 : (1 - day);
    const start = getTodayISO(diffToMon);
    return { startISO: start, endISO: today, label: `Tuần này (${start} → ${today})` };
  }
  if (rangeMode === 'month') {
    const start = today.slice(0, 8) + '01';
    return { startISO: start, endISO: today, label: `Tháng ${today.slice(5, 7)}/${today.slice(0, 4)}` };
  }
  if (rangeMode === 'custom') {
    const s = customStart || today.slice(0, 8) + '01';
    const e = customEnd || today;
    const startISO = s <= e ? s : e;
    const endISO = s <= e ? e : s;
    return { startISO, endISO, label: `${startISO} → ${endISO}` };
  }
  return { startISO: '', endISO: '', label: 'Tất cả thời gian' };
}

export function filterOrdersByRange(orders, rangeMode, customStart, customEnd, getTodayISO, getISODateOnly) {
  const bounds = getDateRangeBounds(rangeMode, customStart, customEnd, getTodayISO);
  const list = (Array.isArray(orders) ? orders : []).filter(o => {
    if (!o) return false;
    if (!bounds.startISO && !bounds.endISO) return true;
    const d = getISODateOnly(o.receivedAt);
    if (bounds.startISO && d < bounds.startISO) return false;
    if (bounds.endISO && d > bounds.endISO) return false;
    return true;
  });
  return { list, bounds };
}

export function computeRevenueMetrics(list) {
  const safe = Array.isArray(list) ? list : [];
  let totalRevenue = 0;
  let cashRevenue = 0;
  let cashCount = 0;
  let transferRevenue = 0;
  let transferCount = 0;
  let paidRevenue = 0;
  let paidCount = 0;
  let unpaidRevenue = 0;
  let unpaidCount = 0;
  let totalItems = 0;
  let totalKg = 0;
  const phones = new Set();

  safe.forEach(o => {
    const amt = Number(o.amount) || 0;
    totalRevenue += amt;
    totalItems += Number(o.totalQty) || 0;
    totalKg += Number(o.clothesKg) || 0;
    if (o.serviceWeights && typeof o.serviceWeights === 'object') {
      Object.values(o.serviceWeights).forEach(w => { totalKg += Number(w) || 0; });
    }
    const ph = String(o.customerPhone || '').replace(/\s+/g, '');
    if (ph) phones.add(ph);

    if (o.paid) {
      paidRevenue += amt;
      paidCount += 1;
      if (normalizePaymentMethod(o.paymentMethod) === 'transfer') {
        transferRevenue += amt;
        transferCount += 1;
      } else {
        cashRevenue += amt;
        cashCount += 1;
      }
    } else {
      unpaidRevenue += amt;
      unpaidCount += 1;
    }
  });

  return {
    totalRevenue,
    totalOrders: safe.length,
    cashRevenue,
    cashCount,
    transferRevenue,
    transferCount,
    paidRevenue,
    paidCount,
    unpaidRevenue,
    unpaidCount,
    totalItems,
    totalKg: Math.round(totalKg * 100) / 100,
    uniqueCustomers: phones.size
  };
}

export function buildRevenueChartSeries(filteredOrders, rangeMode, bounds, getTodayISO, getISODateOnly, formatDateVN) {
  const dayBuckets = new Map();

  // Pre-populate continuous date axis for short ranges (today / 7days / week / month up to 31 days)
  const addDaysBetween = (startISO, endISO) => {
    const s = new Date(startISO + 'T00:00:00');
    const e = new Date(endISO + 'T00:00:00');
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return;
    const diffDays = Math.round((e - s) / 86400000);
    if (diffDays < 0 || diffDays > 35) return;
    for (let i = 0; i <= diffDays; i++) {
      const d = new Date(s.getTime() + i * 86400000);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      dayBuckets.set(iso, { cash: 0, transfer: 0, unpaid: 0 });
    }
  };

  if (rangeMode === 'all' || !bounds.startISO) {
    // Show last 14 days or active days
    const start14 = getTodayISO(-13);
    const today = getTodayISO(0);
    addDaysBetween(start14, today);
  } else {
    addDaysBetween(bounds.startISO, bounds.endISO);
  }

  (filteredOrders || []).forEach(o => {
    const iso = getISODateOnly(o.receivedAt);
    if (!dayBuckets.has(iso)) {
      if (rangeMode === 'all' && dayBuckets.size >= 31) return;
      dayBuckets.set(iso, { cash: 0, transfer: 0, unpaid: 0 });
    }
    const b = dayBuckets.get(iso);
    const amt = Number(o.amount) || 0;
    if (o.paid) {
      if (normalizePaymentMethod(o.paymentMethod) === 'transfer') b.transfer += amt;
      else b.cash += amt;
    } else {
      b.unpaid += amt;
    }
  });

  const sortedKeys = Array.from(dayBuckets.keys()).sort();
  return {
    labels: sortedKeys.map(iso => formatDateVN(iso).slice(0, 5)),
    cashVals: sortedKeys.map(iso => dayBuckets.get(iso).cash),
    transferVals: sortedKeys.map(iso => dayBuckets.get(iso).transfer),
    unpaidVals: sortedKeys.map(iso => dayBuckets.get(iso).unpaid)
  };
}

export function buildCustomerAndDebtInsights(allOrders) {
  const byPhone = new Map();
  (Array.isArray(allOrders) ? allOrders : []).forEach(o => {
    if (!o) return;
    const rawPhone = String(o.customerPhone || '').trim();
    const phoneKey = rawPhone.replace(/\D+/g, '') || ('name:' + String(o.customerName || 'Khach').trim().toLowerCase());
    if (!byPhone.has(phoneKey)) {
      byPhone.set(phoneKey, {
        phoneKey,
        phone: rawPhone,
        name: o.customerName || 'Khách lẻ',
        orderCount: 0,
        totalSpent: 0,
        paidTotal: 0,
        unpaidCount: 0,
        unpaidTotal: 0,
        unpaidOrderIds: [],
        oldestDueDate: '',
        lastVisit: o.receivedAt || ''
      });
    }
    const rec = byPhone.get(phoneKey);
    if (o.customerName && (!rec.name || rec.name === 'Khách lẻ')) rec.name = o.customerName;
    rec.orderCount += 1;
    const amt = Number(o.amount) || 0;
    rec.totalSpent += amt;
    if (o.receivedAt && (!rec.lastVisit || o.receivedAt > rec.lastVisit)) rec.lastVisit = o.receivedAt;
    if (o.paid) {
      rec.paidTotal += amt;
    } else if (amt > 0) {
      rec.unpaidCount += 1;
      rec.unpaidTotal += amt;
      rec.unpaidOrderIds.push(o.id);
      if (o.dueDate && (!rec.oldestDueDate || o.dueDate < rec.oldestDueDate)) {
        rec.oldestDueDate = o.dueDate;
      }
    }
  });

  const allCustomers = Array.from(byPhone.values()).map(c => ({
    ...c,
    isVip: c.orderCount >= 5 || c.totalSpent >= 500000
  }));

  const debtors = allCustomers
    .filter(c => c.unpaidTotal > 0)
    .sort((a, b) => b.unpaidTotal - a.unpaidTotal || b.unpaidCount - a.unpaidCount);

  const topCustomers = allCustomers
    .slice()
    .sort((a, b) => b.totalSpent - a.totalSpent || b.orderCount - a.orderCount)
    .slice(0, 12);

  return { debtors, topCustomers, totalCustomers: allCustomers.length };
}

export function buildDebtReminderText(debtor, settings, formatVND) {
  const shopName = (settings && settings.shopName) || 'Tiệm giặt ủi Ngọc Trí';
  const shopPhone = (settings && settings.shopPhone) || '';
  const bankInfo = (settings && settings.bankId && settings.bankAcc)
    ? ` CK: ${settings.bankId} ${settings.bankAcc} (${settings.bankOwner || ''}).`
    : '';
  const ids = (debtor.unpaidOrderIds || []).join(', ');
  return `[${shopName}] Chào anh/chị ${debtor.name}, hiện anh/chị còn ${debtor.unpaidCount} đơn chưa thanh toán (${ids}) với tổng số tiền ${formatVND(debtor.unpaidTotal)}.${bankInfo} Liên hệ: ${shopPhone}. Xin cảm ơn!`;
}

export function buildBulkDebtSummaryText(debtors, settings, formatVND) {
  const shopName = (settings && settings.shopName) || 'Tiệm giặt ủi Ngọc Trí';
  if (!debtors || !debtors.length) return `[${shopName}] Hiện không có công nợ chưa thu.`;
  const grandTotal = debtors.reduce((s, d) => s + d.unpaidTotal, 0);
  const lines = [
    `DANH SÁCH CÔNG NỢ CHƯA THU — ${shopName}`,
    `Tổng: ${debtors.length} khách • ${formatVND(grandTotal)}`,
    '----------------------------------------'
  ];
  debtors.forEach((d, idx) => {
    lines.push(`${idx + 1}. ${d.name} (${d.phone || 'Chưa có SĐT'}) — ${d.unpaidCount} đơn (${d.unpaidOrderIds.join(', ')}): ${formatVND(d.unpaidTotal)}`);
  });
  return lines.join('\n');
}
