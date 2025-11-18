import React, { useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';
import '../styles/ReturnsPrint.css';

type ReturnReason = 'expired' | 'damaged' | 'wrong' | 'other';

interface Product {
  id: string;
  name: string;
  generic?: string;
  barcode?: string;
  price: number;
}

interface ReturnItem {
  id: string;
  name: string;
  barcode?: string;
  quantity: number;
  price: number;
  reason: ReturnReason;
}

interface Customer {
  _id: string;
  name: string;
  phone: string;
}

interface Sale {
  _id: string;
  total: number;
  prescriptionId?: string;
  createdAt: string;
}

const mockProducts: Product[] = [
  { id: 'p1', name: 'آموکسی‌سیلین 500', generic: 'Amoxicillin', barcode: '6260000000011', price: 120000 },
  { id: 'p2', name: 'پاراتامول 500', generic: 'Acetaminophen', barcode: '6260000000028', price: 80000 },
  { id: 'p3', name: 'ایبوپروفن 400', generic: 'Ibuprofen', barcode: '6260000000035', price: 95000 },
];

// مشتریان از API دریافت خواهند شد

const Returns: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [barcode, setBarcode] = useState('');
  const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);
  const [saleId, setSaleId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState<string | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [saleSearch, setSaleSearch] = useState('');
  const [salePage, setSalePage] = useState(1);
  const [salePages, setSalePages] = useState(1);
  const [saleFromDate, setSaleFromDate] = useState('');
  const [saleToDate, setSaleToDate] = useState('');
  const [saleMinTotal, setSaleMinTotal] = useState('');
  const [saleMaxTotal, setSaleMaxTotal] = useState('');
  const receiptRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return mockProducts;
    return mockProducts.filter(
      p =>
        p.name.toLowerCase().includes(term) ||
        (p.generic || '').toLowerCase().includes(term) ||
        (p.barcode || '').includes(term)
    );
  }, [searchTerm]);

  useEffect(() => {
    if (!barcode) return;
    const product = mockProducts.find(p => p.barcode === barcode);
    if (product) {
      addToReturn(product);
    }
    // پاک کردن ورودی برای اسکن بعدی
    setBarcode('');
  }, [barcode]);

  // دریافت لیست مشتریان از API با قابلیت جستجو
  useEffect(() => {
    const timeout = setTimeout(async () => {
      try {
        setCustomersLoading(true);
        setCustomersError(null);
        const res = await api.get('/customers', {
          params: customerSearch ? { search: customerSearch } : {},
        });
        setCustomers(res.data?.data || []);
      } catch (err) {
        console.error('خطا در دریافت مشتریان:', err);
        // @ts-ignore
        setCustomersError(err?.response?.data?.error || 'خطا در دریافت مشتریان');
      } finally {
        setCustomersLoading(false);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [customerSearch]);

  // دریافت فهرست فروش‌ها از API با جستجوی سروری و صفحه‌بندی
  useEffect(() => {
    const timeout = setTimeout(async () => {
      try {
        const res = await api.get('/sales', {
          params: {
            search: saleSearch || undefined,
            page: salePage,
            limit: 20,
            fromDate: saleFromDate || undefined,
            toDate: saleToDate || undefined,
            minTotal: saleMinTotal || undefined,
            maxTotal: saleMaxTotal || undefined,
          },
        });
        setSales(res.data?.data || []);
        setSalePages(res.data?.pages || 1);
      } catch (err) {
        console.error('خطا در دریافت فروش‌ها:', err);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [saleSearch, salePage, saleFromDate, saleToDate, saleMinTotal, saleMaxTotal]);

  // بازنشانی صفحه هنگام تغییر عبارت جستجو
  useEffect(() => {
    setSalePage(1);
  }, [saleSearch]);

  // بازنشانی صفحه هنگام تغییر فیلترهای تاریخ/مبلغ
  useEffect(() => {
    setSalePage(1);
  }, [saleFromDate, saleToDate, saleMinTotal, saleMaxTotal]);

  const selectedCustomer = useMemo(() => customers.find(c => c._id === customerId), [customers, customerId]);

  const addToReturn = (product: Product) => {
    setReturnItems(prev => {
      const idx = prev.findIndex(i => i.id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          barcode: product.barcode,
          quantity: 1,
          price: product.price,
          reason: 'wrong',
        },
      ];
    });
  };

  const updateQuantity = (id: string, quantity: number) => {
    setReturnItems(items => items.map(i => (i.id === id ? { ...i, quantity: Math.max(1, quantity) } : i)));
  };

  const updateReason = (id: string, reason: ReturnReason) => {
    setReturnItems(items => items.map(i => (i.id === id ? { ...i, reason } : i)));
  };

  const removeItem = (id: string) => {
    setReturnItems(items => items.filter(i => i.id !== id));
  };

  const totalRefund = useMemo(() => {
    return returnItems.reduce((sum, i) => sum + i.quantity * i.price, 0);
  }, [returnItems]);

  const submitReturn = async () => {
    if (returnItems.length === 0) {
      alert('لیست مرجوعی خالی است.');
      return;
    }

    const returnPayload = {
      products: returnItems.map(item => ({
        product: item.id, // In a real app, this should be the ObjectId from the DB
        name: item.name,
        quantity: item.quantity,
        unitPrice: item.price,
        reason: item.reason,
      })),
      totalRefund,
      saleId: saleId || undefined,
      customerId: customerId || undefined,
      notes: 'Return from POS',
    };

    try {
      const response = await api.post('/returns', returnPayload);
      if (response.data.success) {
        alert('مرجوعی با موفقیت ثبت شد.');
        setReturnItems([]);
      } else {
        alert('خطا در ثبت مرجوعی: ' + response.data.error);
      }
    } catch (err) {
      console.error('خطا در ارتباط با سرور:', err);
      alert('خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.');
    }
  };

  const printReceipt = () => {
    // نمایش موقت بخش رسید برای چاپ
    const el = receiptRef.current;
    if (el) {
      const prevDisplay = el.style.display;
      el.style.display = 'block';
      window.print();
      el.style.display = prevDisplay || 'none';
    } else {
      window.print();
    }
  };

  return (
    <div className="returns-container">
      <h2>مرجوعی کالا</h2>

      <div className="returns-form-extra">
        <div className="form-group">
          <label htmlFor="customer-select">مشتری</label>
          <input
            type="text"
            placeholder="جستجوی مشتری (نام/تلفن)"
            value={customerSearch}
            onChange={(e) => setCustomerSearch(e.target.value)}
            className="returns-input"
            style={{ marginBottom: 8 }}
          />
          <select
            id="customer-select"
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="returns-input"
          >
            <option value="">انتخاب مشتری</option>
            {customers.map(c => (
              <option key={c._id} value={c._id}>{c.name} - {c.phone}</option>
            ))}
          </select>
          {customersLoading && <div className="muted" style={{ marginTop: 6 }}>در حال بارگذاری مشتری‌ها...</div>}
          {customersError && <div className="error" style={{ marginTop: 6 }}>{customersError}</div>}
        </div>
        <div className="form-group">
          <label htmlFor="sale-select">انتخاب فروش (اختیاری)</label>
          <input
            type="text"
            placeholder="جستجوی فروش (نسخه/مبلغ/تاریخ)"
            value={saleSearch}
            onChange={(e) => setSaleSearch(e.target.value)}
            className="returns-input"
            style={{ marginBottom: 8 }}
          />
          <select
            id="sale-select"
            value={saleId}
            onChange={(e) => setSaleId(e.target.value)}
            className="returns-input"
          >
            <option value="">انتخاب فروش</option>
            {sales.map(s => (
              <option key={s._id} value={s._id}>
                {new Date(s.createdAt).toLocaleDateString('fa-IR')} — {s.total.toLocaleString()} — نسخه: {s.prescriptionId || '-'}
              </option>
            ))}
          </select>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 8 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>از تاریخ</label>
              <input
                type="date"
                value={saleFromDate}
                onChange={(e) => setSaleFromDate(e.target.value)}
                className="returns-input"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>تا تاریخ</label>
              <input
                type="date"
                value={saleToDate}
                onChange={(e) => setSaleToDate(e.target.value)}
                className="returns-input"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>حداقل مبلغ</label>
              <input
                type="number"
                min={0}
                placeholder="مثلاً 100000"
                value={saleMinTotal}
                onChange={(e) => setSaleMinTotal(e.target.value)}
                className="returns-input"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>حداکثر مبلغ</label>
              <input
                type="number"
                min={0}
                placeholder="مثلاً 500000"
                value={saleMaxTotal}
                onChange={(e) => setSaleMaxTotal(e.target.value)}
                className="returns-input"
              />
            </div>
          </div>
          {salePages > 1 && (
            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className="returns-input"
                onClick={() => setSalePage(p => Math.max(1, p - 1))}
                disabled={salePage <= 1}
              >صفحه قبل</button>
              <span>صفحه {salePage} از {salePages}</span>
              <button
                type="button"
                className="returns-input"
                onClick={() => setSalePage(p => Math.min(salePages, p + 1))}
                disabled={salePage >= salePages}
              >صفحه بعد</button>
            </div>
          )}
        </div>
      </div>

      <div className="returns-inputs">
        <input
          type="text"
          placeholder="اسکن/ورود بارکد"
          value={barcode}
          onChange={(e) => setBarcode(e.target.value)}
          className="returns-input"
        />
        <input
          type="text"
          placeholder="جستجو بر اساس نام یا ژنریک"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="returns-input"
        />
      </div>

      <div className="returns-results">
        <h4>نتایج جستجو</h4>
        <ul>
          {filtered.map(p => (
            <li key={p.id} className="returns-result-item">
              <span>{p.name}</span>
              <span className="muted">{p.generic}</span>
              <button onClick={() => addToReturn(p)}>افزودن به مرجوعی</button>
            </li>
          ))}
        </ul>
      </div>

      <div className="data-table-container returns-table-wrapper">
        <table className="data-table returns-table">
          <thead>
            <tr>
              <th>کالا</th>
              <th>بارکد</th>
              <th>تعداد</th>
              <th>قیمت واحد</th>
              <th>دلیل مرجوعی</th>
              <th>حذف</th>
            </tr>
          </thead>
          <tbody>
            {returnItems.map(item => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.barcode || '-'}</td>
                <td>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item.id, Number(e.target.value))}
                  />
                </td>
                <td>{item.price.toLocaleString()} ریال</td>
                <td>
                  <select value={item.reason} onChange={(e) => updateReason(item.id, e.target.value as ReturnReason)}>
                    <option value="expired">انقضایی</option>
                    <option value="damaged">آسیب‌دیده</option>
                    <option value="wrong">اشتباه/عدم‌نیاز</option>
                    <option value="other">سایر</option>
                  </select>
                </td>
                <td>
                  <button className="danger" onClick={() => removeItem(item.id)}>حذف</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="returns-summary">
        <div>جمع مرجوعی: {totalRefund.toLocaleString()} ریال</div>
        <div className="returns-actions">
          <button onClick={submitReturn}>ثبت مرجوعی</button>
          <button onClick={printReceipt}>چاپ رسید مرجوعی</button>
        </div>
      </div>

      {/* رسید قابل چاپ */}
      <div ref={receiptRef} className="returns-receipt" style={{ display: 'none' }}>
        <h3>رسید مرجوعی</h3>
        <div>
          <div>شناسه فروش: {saleId || '-'}</div>
          <div>مشتری: {selectedCustomer ? `${selectedCustomer.name} (${selectedCustomer.phone})` : '-'}</div>
          <div>تاریخ: {new Date().toLocaleString('fa-IR')}</div>
        </div>
        <hr />
        <ul>
          {returnItems.map(i => (
            <li key={i.id}>
              {i.name} × {i.quantity} — {i.price.toLocaleString()} ریال — دلیل: {i.reason}
            </li>
          ))}
        </ul>
        <div>جمع کل: {totalRefund.toLocaleString()} ریال</div>
      </div>
    </div>
  );
};

export default Returns;
