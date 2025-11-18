import React, { useMemo, useState } from 'react';
import axios from 'axios';

type RawRow = Record<string, string>;
interface ProductPayload {
  name: string;
  description: string;
  price: number;
  stock: number;
  lowStock?: number;
  category: string;
  supplier: string;
}

const parseCSV = async (file: File): Promise<RawRow[]> => {
  const text = await file.text();
  const lines = text.replace(/\r\n?/g, '\n').split('\n').filter(l => l.trim().length > 0);
  if (lines.length === 0) return [];
  // Simple CSV parser with quotes handling
  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { // escaped quote
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    result.push(cur);
    return result.map(s => s.trim());
  };
  const headers = parseLine(lines[0]).map(h => h.trim());
  const rows: RawRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseLine(lines[i]);
    const row: RawRow = {};
    headers.forEach((h, idx) => { row[h] = cols[idx] ?? ''; });
    rows.push(row);
  }
  return rows;
};

const normalize = (row: RawRow): ProductPayload | null => {
  const name = row.name?.trim();
  const description = row.description?.trim();
  const category = row.category?.trim();
  const supplier = row.supplier?.trim();
  const price = Number(row.price ?? '');
  const stock = Number(row.stock ?? '');
  const lowStock = row.lowStock ? Number(row.lowStock) : undefined;
  if (!name || !description || !category || !supplier || Number.isNaN(price) || Number.isNaN(stock)) {
    return null;
  }
  return { name, description, category, supplier, price, stock, lowStock };
};

const ImportProducts: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<RawRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [result, setResult] = useState<any>(null);

  const validPayloads: ProductPayload[] = useMemo(() => {
    return rows.map(normalize).filter((x): x is ProductPayload => !!x);
  }, [rows]);

  const invalidCount = useMemo(() => rows.length - validPayloads.length, [rows, validPayloads]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    setResult(null);
    const f = e.target.files?.[0] || null;
    setFile(f);
    if (f) {
      try {
        const parsed = await parseCSV(f);
        setRows(parsed);
      } catch (err: any) {
        setError('خطا در خواندن فایل CSV');
      }
    } else {
      setRows([]);
    }
  };

  const handleImport = async () => {
    try {
      setLoading(true);
      setError('');
      setResult(null);
      const token = localStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await axios.post('http://localhost:5000/api/products/bulk', validPayloads, { headers });
      setResult(res.data?.data || res.data);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'خطا در واردسازی محصولات');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="products-container">
      <div className="products-header">
        <h1>واردسازی CSV محصولات</h1>
      </div>

      <div className="filters-section" style={{ alignItems: 'center' }}>
        <input type="file" accept=".csv,text/csv" onChange={handleFile} />
        <button className="btn btn-primary" disabled={!validPayloads.length || loading} onClick={handleImport}>
          {loading ? 'در حال واردسازی...' : 'شروع واردسازی'}
        </button>
      </div>

      <div className="products-table-container">
        <div style={{ padding: 12 }}>
          <p className="muted">فرمت ستون‌ها: name, description, price, stock, lowStock(optional), category, supplier</p>
          {error && <div className="error" style={{ marginTop: 8 }}>{error}</div>}
          {file && <div className="muted" style={{ marginTop: 8 }}>تعداد ردیف‌ها: {rows.length} | معتبر: {validPayloads.length} | نامعتبر: {invalidCount}</div>}
          {result && (
            <div className="muted" style={{ marginTop: 8 }}>
              نتیجه: ایجاد {result.created || 0} | به‌روزرسانی {result.updated || 0}
            </div>
          )}
        </div>

        {rows.length > 0 && (
          <table className="products-table">
            <thead>
              <tr>
                <th>نام</th>
                <th>توضیح</th>
                <th>قیمت</th>
                <th>موجودی</th>
                <th>حداقل مطلوب</th>
                <th>دسته</th>
                <th>تأمین‌کننده</th>
              </tr>
            </thead>
            <tbody>
              {validPayloads.slice(0, 50).map((p, idx) => (
                <tr key={idx}>
                  <td>{p.name}</td>
                  <td>{p.description}</td>
                  <td>{p.price}</td>
                  <td>{p.stock}</td>
                  <td>{p.lowStock ?? '-'}</td>
                  <td>{p.category}</td>
                  <td>{p.supplier}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ImportProducts;

