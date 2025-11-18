import React, { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import '../styles/ReturnsList.css';

interface ReturnItem {
  product: string; // ObjectId
  name: string;
  quantity: number;
  unitPrice: number;
  reason: string;
}

interface ReturnDoc {
  _id: string;
  products: ReturnItem[];
  totalRefund: number;
  customer?: { _id: string; name: string; phone?: string } | null;
  sale?: { _id: string; total: number } | null;
  notes?: string;
  createdAt: string;
}

const ReturnsList: React.FC = () => {
  const [returns, setReturns] = useState<ReturnDoc[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReturns = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/returns');
      setReturns(res.data.data || []);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'خطا در دریافت سوابق مرجوعی');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return returns;
    return returns.filter(r => {
      const customerStr = `${r.customer?.name || ''} ${r.customer?.phone || ''}`.toLowerCase();
      const notesStr = (r.notes || '').toLowerCase();
      const itemsStr = r.products.map(p => p.name.toLowerCase()).join(' ');
      return (
        customerStr.includes(term) ||
        notesStr.includes(term) ||
        itemsStr.includes(term)
      );
    });
  }, [returns, search]);

  return (
    <div className="returns-list-container">
      <h2>سوابق مرجوعی</h2>
      <div className="returns-list-actions">
        <input
          type="text"
          placeholder="جستجو بر اساس مشتری، توضیحات یا نام کالا"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <button className="btn btn-secondary" onClick={fetchReturns}>تازه‌سازی</button>
      </div>

      {loading && <div className="muted">در حال بارگذاری...</div>}
      {error && <div className="error">{error}</div>}

      <div className="data-table-container">
      <table className="data-table returns-list-table">
        <thead>
          <tr>
            <th>تاریخ</th>
            <th>مشتری</th>
            <th>تعداد اقلام</th>
            <th>جمع مرجوعی</th>
            <th>توضیحات</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(r => (
            <tr key={r._id}>
              <td>{new Date(r.createdAt).toLocaleString('fa-IR')}</td>
              <td>{r.customer ? `${r.customer.name} (${r.customer.phone || '-'})` : '-'}</td>
              <td>{r.products.reduce((sum, p) => sum + p.quantity, 0)}</td>
              <td>{r.totalRefund.toLocaleString()} ریال</td>
              <td>{r.notes || '-'}</td>
            </tr>
          ))}
          {!loading && filtered.length === 0 && (
            <tr>
              <td colSpan={5} className="muted">موردی یافت نشد</td>
            </tr>
          )}
        </tbody>
      </table>
      </div>
    </div>
  );
};

export default ReturnsList;
