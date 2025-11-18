import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

interface Product {
  _id: string;
  name: string;
  supplier?: string;
  category?: string;
  stock?: number;
  lowStock?: number;
}

type Group = {
  supplier: string;
  items: Product[];
};

const toCSV = (groups: Group[]) => {
  const rows: string[] = [];
  rows.push('supplier,name,category,stock,lowStock');
  groups.forEach(g => {
    g.items.forEach(p => {
      const fields = [
        (g.supplier || '-').replace(/,/g, ' '),
        (p.name || '').replace(/,/g, ' '),
        (p.category || '-').replace(/,/g, ' '),
        String(p.stock ?? 0),
        String(p.lowStock ?? 10),
      ];
      rows.push(fields.join(','));
    });
  });
  return rows.join('\n');
};

const Reorder: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/products');
        const payload = Array.isArray(res.data) ? res.data : res.data.data;
        const normalized = payload.map((p: Product) => ({
          ...p,
          stock: p.stock ?? 0,
          lowStock: p.lowStock ?? 10,
        }));
        setProducts(normalized);
      } catch (err: any) {
        setError('عدم دسترسی به فهرست محصولات');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const lowStockItems = useMemo(() => products.filter(p => (p.stock ?? 0) <= (p.lowStock ?? 10)), [products]);
  const grouped = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of lowStockItems) {
      const key = p.supplier || 'نامشخص';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return Array.from(map.entries()).map(([supplier, items]) => ({ supplier, items }));
  }, [lowStockItems]);

  const downloadCSV = () => {
    const csv = toCSV(grouped);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reorder.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="inventory-container"><h1>گزارش سفارش مجدد</h1><p>در حال بارگذاری...</p></div>;

  return (
    <div className="inventory-container">
      <h1>گزارش سفارش مجدد</h1>
      {error && <div className="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <div style={{ marginBottom: 12 }}>
        <button className="btn btn-primary" onClick={downloadCSV}>دانلود CSV</button>
      </div>
      <table className="inventory-table">
        <thead>
          <tr>
            <th>تأمین‌کننده</th>
            <th>نام دارو</th>
            <th>دسته</th>
            <th>موجودی</th>
            <th>حداقل مطلوب</th>
          </tr>
        </thead>
        <tbody>
          {grouped.map(group => (
            <>
              {group.items.map((p, idx) => (
                <tr key={`${group.supplier}-${p._id}-${idx}`} className="low-stock">
                  <td>{idx === 0 ? group.supplier : ''}</td>
                  <td>{p.name}</td>
                  <td>{p.category || '-'}</td>
                  <td>{p.stock}</td>
                  <td>{p.lowStock}</td>
                </tr>
              ))}
            </>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Reorder;

