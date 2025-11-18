import React, { useEffect, useMemo, useState } from 'react';

type IranDrug = {
  id: number;
  genericCode: string | null;
  genericName: string | null;
  genericNameFa: string | null;
  brandName: string | null;
  brandNameFa: string | null;
  dosageForm: string | null;
  administrationRoute: string | null;
  supplier: string | null;
};

type ApiResponse = {
  data: IranDrug[];
  pagination: { total: number; page: number; pages: number; limit: number };
};

const IranDrugs: React.FC = () => {
  const [items, setItems] = useState<IranDrug[]>([]);
  const [q, setQ] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(50);
  const [total, setTotal] = useState<number>(0);
  const [pages, setPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [dosageForm, setDosageForm] = useState<string>('');
  const [administrationRoute, setAdministrationRoute] = useState<string>('');
  const [supplier, setSupplier] = useState<string>('');
  const [genericCode, setGenericCode] = useState<string>('');
  const [fields, setFields] = useState<string[]>([
    'genericName',
    'genericNameFa',
    'brandName',
    'brandNameFa',
    'supplier',
    'genericCode',
  ]);
  const [idFrom, setIdFrom] = useState<string>('');
  const [idTo, setIdTo] = useState<string>('');
  const [responseMs, setResponseMs] = useState<number | null>(null);

  const params = useMemo(() => {
    const p = new URLSearchParams({ q, page: String(page), limit: String(limit), dosageForm, administrationRoute, supplier, genericCode });
    if (fields.length) p.set('fields', fields.join(','));
    if (idFrom) p.set('idFrom', idFrom);
    if (idTo) p.set('idTo', idTo);
    return p;
  }, [q, page, limit, dosageForm, administrationRoute, supplier, genericCode, fields, idFrom, idTo]);

  const API_BASE = (import.meta as any).env?.VITE_API_BASE || 'http://localhost:5000';

  useEffect(() => {
    const controller = new AbortController();
    const start = performance.now();
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_BASE}/api/v1/iran-drugs?${params.toString()}`, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json: ApiResponse = await res.json();
        setItems(json.data);
        setTotal(json.pagination.total);
        setPages(json.pagination.pages);
        setResponseMs(Math.round(performance.now() - start));
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setError(err?.message || 'خطا در دریافت داده');
        }
      } finally {
        setLoading(false);
      }
    };
    const t = setTimeout(load, 300);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [params]);

  const onSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
  };

  return (
    <div className="products-container">
      <div className="products-header">
        <h1>جدول داروهای واردشده از اکسل</h1>
      </div>
      <p className="muted">مشاهده و جستجوی رکوردهای جدول IranDrugs</p>

      <form onSubmit={onSubmitSearch} style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <input
          placeholder="جستجو در نام ژنریک/ترجمه/برند/تامین‌کننده/کد"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ flex: 1 }}
        />
        <input
          placeholder="تامین‌کننده"
          value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
          style={{ minWidth: 160 }}
        />
        <input
          placeholder="کد ژنریک"
          value={genericCode}
          onChange={(e) => setGenericCode(e.target.value)}
          style={{ minWidth: 140 }}
        />
        <select value={dosageForm} onChange={(e) => setDosageForm(e.target.value)}>
          <option value="">همه اشکال دارویی</option>
          <option value="Tablet">قرص</option>
          <option value="Capsule">کپسول</option>
          <option value="Syrup">شربت</option>
          <option value="Injection">آمپول/تزریقی</option>
          <option value="Ointment">پماد</option>
          <option value="Cream">کرم</option>
          <option value="Gel">ژل</option>
          <option value="Drop">قطره</option>
          <option value="Suppository">شیاف</option>
          <option value="Spray">اسپری</option>
          <option value="Patch">پچ</option>
          <option value="Solution">محلول</option>
          <option value="Suspension">سوسپانسیون</option>
          <option value="Powder">پودر/گرانول</option>
        </select>
        <select value={administrationRoute} onChange={(e) => setAdministrationRoute(e.target.value)}>
          <option value="">همه روش‌های مصرف</option>
          <option value="Oral">خوراکی</option>
          <option value="Parenteral">تزریقی</option>
          <option value="Topical">موضعی/پوستی</option>
          <option value="Ophthalmic">چشمی</option>
          <option value="Otic">گوشی</option>
          <option value="Nasal">بینی</option>
          <option value="Inhalation">استنشاقی</option>
          <option value="Rectal">رکتال</option>
          <option value="Vaginal">واژینال</option>
          <option value="Sublingual">زیرزبانی/بوکال</option>
        </select>
        <input
          type="number"
          placeholder="شناسه از"
          value={idFrom}
          onChange={(e) => setIdFrom(e.target.value)}
          style={{ width: 120 }}
        />
        <input
          type="number"
          placeholder="شناسه تا"
          value={idTo}
          onChange={(e) => setIdTo(e.target.value)}
          style={{ width: 120 }}
        />
        <select value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
          <option value={25}>25</option>
          <option value={50}>50</option>
          <option value={100}>100</option>
          <option value={200}>200</option>
        </select>
        <button className="btn btn-outline" type="submit">اعمال</button>
      </form>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <span className="muted">جستجو در فیلدها:</span>
        {[
          { key: 'genericName', label: 'نام ژنریک' },
          { key: 'genericNameFa', label: 'نام ژنریک (فارسی)' },
          { key: 'brandName', label: 'نام برند' },
          { key: 'brandNameFa', label: 'نام تجاری (فارسی)' },
          { key: 'supplier', label: 'تامین‌کننده' },
          { key: 'genericCode', label: 'کد ژنریک' },
          { key: 'dosageForm', label: 'شکل دارویی' },
          { key: 'administrationRoute', label: 'روش مصرف' },
        ].map((f) => (
          <label key={f.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <input
              type="checkbox"
              checked={fields.includes(f.key)}
              onChange={(e) => {
                setFields((prev) => {
                  const next = new Set(prev);
                  if (e.target.checked) next.add(f.key);
                  else next.delete(f.key);
                  return Array.from(next);
                });
              }}
            />
            {f.label}
          </label>
        ))}
      </div>

      {loading && <div>در حال بارگذاری...</div>}
      {error && <div className="error">{error}</div>}

      {!loading && !error && (
        <div className="products-table-container">
          <div style={{ maxHeight: '60vh', overflowY: 'auto', overflowX: 'auto' }}>
            <table className="products-table">
              <thead style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--color-table-header)' }}>
                <tr>
                  <th style={{ width: 60 }}>#</th>
                  <th>کد ژنریک</th>
                  <th>نام ژنریک</th>
                  <th>نام ژنریک (فارسی)</th>
                  <th>نام برند</th>
                  <th>نام تجاری (فارسی)</th>
                  <th>شکل دارویی</th>
                  <th>روش مصرف</th>
                  <th>تامین‌کننده</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr key={it.id}>
                    <td>{(page - 1) * limit + idx + 1}</td>
                    <td>{it.genericCode || '-'}</td>
                    <td>{it.genericName || '-'}</td>
                    <td>{it.genericNameFa || '-'}</td>
                    <td>{it.brandName || '-'}</td>
                    <td>{it.brandNameFa || '-'}</td>
                    <td>{it.dosageForm || '-'}</td>
                    <td>{it.administrationRoute || '-'}</td>
                    <td>{it.supplier || '-'}</td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center' }}>داده‌ای یافت نشد</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
        <button className="btn" onClick={() => setPage((p) => Math.max(p - 1, 1))} disabled={page <= 1}>قبلی</button>
        <span>
          صفحه {page} از {pages} | مجموع: {total}
        </span>
        {responseMs != null && (
          <span className="muted">زمان پاسخ: {responseMs} ms</span>
        )}
        <button className="btn" onClick={() => setPage((p) => Math.min(p + 1, pages))} disabled={page >= pages}>بعدی</button>
      </div>
    </div>
  );
};

export default IranDrugs;
