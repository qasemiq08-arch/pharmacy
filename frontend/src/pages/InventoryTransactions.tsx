import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface TxItem {
  _id: string;
  product: { _id: string; name: string; supplier?: string; category?: string } | string;
  type: 'in' | 'out' | 'adjust' | 'sale' | 'return';
  quantity: number;
  oldStock: number;
  newStock: number;
  reason?: string;
  createdAt: string;
}

const InventoryTransactions: React.FC = () => {
  const [items, setItems] = useState<TxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [type, setType] = useState<string>('');
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');

  const fetchTx = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/inventory-transactions', {
        params: {
          type: type || undefined,
          fromDate: from || undefined,
          toDate: to || undefined,
          limit: 50,
        },
      });
      setItems(res.data?.data || []);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'عدم دسترسی به تاریخچه تراکنش‌ها');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTx();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="inventory-container">
      <h1>تاریخچه تراکنش‌های موجودی</h1>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8, marginBottom: 12 }}>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">همه انواع</option>
          <option value="in">ورودی</option>
          <option value="out">خروجی</option>
          <option value="adjust">تنظیم</option>
          <option value="sale">فروش</option>
          <option value="return">مرجوعی</option>
        </select>
        <label>
          از تاریخ
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ marginInlineStart: 6 }} />
        </label>
        <label>
          تا تاریخ
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ marginInlineStart: 6 }} />
        </label>
        <button className="btn" onClick={fetchTx}>اعمال فیلتر</button>
      </div>

      {error && <div className="alert" style={{ marginBottom: 12 }}>{error}</div>}

      <table className="inventory-table">
        <thead>
          <tr>
            <th>کالا</th>
            <th>نوع</th>
            <th>تغییر</th>
            <th>قبل</th>
            <th>بعد</th>
            <th>علت/ارجاع</th>
            <th>تاریخ</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => {
            const prodName = typeof it.product === 'object' ? it.product.name : String(it.product);
            const delta = it.newStock - it.oldStock;
            return (
              <tr key={it._id} className={it.newStock < it.oldStock ? 'low-stock' : ''}>
                <td>{prodName}</td>
                <td>{it.type === 'in' ? 'ورودی' : it.type === 'out' ? 'خروجی' : it.type === 'adjust' ? 'تنظیم' : it.type === 'sale' ? 'فروش' : 'مرجوعی'}</td>
                <td>{delta > 0 ? `+${delta}` : delta}</td>
                <td>{it.oldStock}</td>
                <td>{it.newStock}</td>
                <td>{it.reason || '-'}</td>
                <td>{new Date(it.createdAt).toLocaleString('fa-IR')}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default InventoryTransactions;
