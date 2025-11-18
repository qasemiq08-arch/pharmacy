import React, { useEffect, useMemo, useState, useContext } from 'react';
import { purchaseOrderService, type PurchaseOrderDTO } from '../services/purchaseOrderService';
import { productService } from '../services/productService';
import { AuthContext } from '../context/AuthContext';

type Product = { _id: string; name: string; supplier?: string; category?: string };

const SupplierOrders: React.FC = () => {
  const [orders, setOrders] = useState<PurchaseOrderDTO[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [supplier, setSupplier] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [items, setItems] = useState<{ product?: string; quantity?: number; unitPrice?: number }[]>([{ product: undefined, quantity: undefined }]);
  const [itemInput, setItemInput] = useState<string[]>(['']);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [activeRow, setActiveRow] = useState<number | null>(null);
  const [searching, setSearching] = useState<boolean>(false);
  const debounceRef = React.useRef<number | null>(null);
  const auth = useContext(AuthContext);
  const isAdmin = (auth?.user?.role === 'admin');

  useEffect(() => {
    (async () => {
      try {
        const [ordersRes, productsRes] = await Promise.all([
          purchaseOrderService.getOrders({ page: 1, limit: 50 }),
          productService.getProducts(),
        ]);
        const payload = Array.isArray(ordersRes?.data) ? ordersRes.data : [];
        setOrders(payload);
        setProducts(productsRes.map(p => ({ _id: String(p._id || ''), name: p.name, supplier: p.supplier, category: p.category })));
      } catch (err: any) {
        setError(err?.response?.data?.error || 'عدم دسترسی به سفارشات یا محصولات');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const addItemRow = () => {
    setItems(prev => [...prev, { product: undefined, quantity: undefined }]);
    setItemInput(prev => [...prev, '']);
  };
  const removeItemRow = (idx: number) => {
    setItems(prev => prev.filter((_, i) => i !== idx));
    setItemInput(prev => prev.filter((_, i) => i !== idx));
  };

  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3000);
  };

  const submitOrder = async () => {
    try {
      const normalized = items.filter(it => it.product && Number(it.quantity) > 0).map(it => ({ product: String(it.product), quantity: Number(it.quantity || 0), unitPrice: it.unitPrice }));
      if (!supplier.trim()) return alert('نام تأمین‌کننده را وارد کنید');
      if (normalized.length === 0) return alert('حداقل یک قلم با مقدار وارد کنید');
      const res = await purchaseOrderService.createOrder({ supplier: supplier.trim(), items: normalized });
      setOrders(prev => [res.data, ...prev]);
      setSupplier('');
      setItems([{ product: undefined, quantity: undefined }]);
      setItemInput(['']);
      showToast('success', 'سفارش ثبت شد');
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'ثبت سفارش ممکن نشد');
    }
  };

  const receiveOrder = async (id: string) => {
    try {
      const res = await purchaseOrderService.receiveOrder(id);
      setOrders(prev => prev.map(o => (o._id === id ? res.data : o)));
      showToast('success', 'دریافت سفارش ثبت شد و موجودی به‌روزرسانی شد');
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'ثبت دریافت ممکن نشد');
    }
  };

  const updateStatus = async (id: string, status: PurchaseOrderDTO['status']) => {
    if (!confirm(`تغییر وضعیت سفارش به «${statuses[status]}» تایید می‌شود؟`)) return;
    try {
      const res = await purchaseOrderService.updateStatus(id, status);
      setOrders(prev => prev.map(o => (o._id === id ? res.data : o)));
      showToast('success', 'وضعیت سفارش به‌روزرسانی شد');
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'به‌روزرسانی وضعیت ممکن نشد');
    }
  };

  const [receiving, setReceiving] = useState<Record<string, number>>({});
  const setReceiveQty = (productId: string, qty: number) => {
    setReceiving(prev => ({ ...prev, [productId]: qty }));
  };
  const submitPartialReceive = async (orderId: string) => {
    const items = Object.entries(receiving)
      .filter(([_, q]) => Number(q) > 0)
      .map(([pid, q]) => ({ product: pid, quantity: Number(q) }));
    if (items.length === 0) return showToast('error', 'مقداری برای دریافت وارد کنید');
    if (!confirm('ثبت دریافت جزئی تایید می‌شود؟')) return;
    try {
      const res = await purchaseOrderService.receiveItems(orderId, items);
      setOrders(prev => prev.map(o => (o._id === orderId ? res.data : o)));
      setReceiving({});
      showToast('success', 'دریافت جزئی ثبت شد');
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'ثبت دریافت جزئی ممکن نشد');
    }
  };

  const statuses: Record<PurchaseOrderDTO['status'], string> = {
    draft: 'پیش‌نویس',
    ordered: 'ثبت سفارش',
    confirmed: 'تأیید شده',
    shipped: 'ارسال شده',
    partially_received: 'دریافت جزئی',
    received: 'دریافت کامل',
    canceled: 'لغو شده',
  };

  const StatusStepper: React.FC<{ status: PurchaseOrderDTO['status'] }> = ({ status }) => {
    const steps: PurchaseOrderDTO['status'][] = ['ordered', 'confirmed', 'shipped', 'partially_received', 'received'];
    const activeIndex = Math.max(0, steps.indexOf(status));
    return (
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {steps.map((st, idx) => (
          <div key={st} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ padding: '4px 8px', borderRadius: 12, background: idx <= activeIndex ? 'var(--color-success-bg, #e6f7e6)' : 'var(--color-surface, #f5f5f5)', border: '1px solid var(--color-border, #ddd)' }}>
              <span style={{ fontSize: 12 }}>{statuses[st]}</span>
            </div>
            {idx < steps.length - 1 && <span className="muted">›</span>}
          </div>
        ))}
      </div>
    );
  };

  const nextStatuses: Record<PurchaseOrderDTO['status'], PurchaseOrderDTO['status'][]> = {
    draft: ['ordered', 'canceled'],
    ordered: ['confirmed', 'canceled'],
    confirmed: ['shipped', 'canceled'],
    shipped: ['partially_received', 'received'],
    partially_received: ['received'],
    received: [],
    canceled: [],
  };
  const canFullReceive = (st: PurchaseOrderDTO['status']) => ['ordered', 'confirmed', 'shipped', 'partially_received'].includes(st);
  const canPartialReceive = (st: PurchaseOrderDTO['status']) => ['ordered', 'confirmed', 'shipped', 'partially_received'].includes(st);

  if (loading) return <div className="inventory-container"><h1>سفارش تأمین‌کننده</h1><p>در حال بارگذاری...</p></div>;

  return (
    <div className="inventory-container">
      <h1>مدیریت سفارش تأمین‌کننده</h1>

      {error && <div className="alert" style={{ marginBottom: 12 }}>{error}</div>}

      <div className="surface" style={{ marginBottom: 16, padding: 12 }}>
        <h2 style={{ marginTop: 0 }}>ثبت سفارش جدید</h2>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
          <input type="text" placeholder="نام تأمین‌کننده" value={supplier} onChange={(e) => setSupplier(e.target.value)} style={{ flex: 1 }} />
          <button className="btn btn-primary" onClick={submitOrder}>ثبت سفارش</button>
        </div>
        <div className="data-table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>محصول</th>
                <th>مقدار</th>
                <th>قیمت واحد (اختیاری)</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => (
                <tr key={idx}>
                  <td>
                     <div style={{ position: 'relative' }}>
                       <input
                         placeholder="نام محصول را تایپ کنید"
                         value={itemInput[idx] || ''}
                         onChange={(e) => {
                           const text = e.target.value;
                           setActiveRow(idx);
                           setItemInput(prev => prev.map((p, i) => i === idx ? text : p));
                           // Debounced async search
                           if (debounceRef.current) {
                             window.clearTimeout(debounceRef.current);
                           }
                           debounceRef.current = window.setTimeout(async () => {
                             const q = text.trim();
                             if (!q) { setSuggestions([]); return; }
                             try {
                               setSearching(true);
                               const res = await productService.searchProducts(q);
                               setSuggestions(res.map(p => ({ _id: String(p._id || ''), name: p.name, supplier: p.supplier, category: p.category })));
                             } catch (e) {
                               setSuggestions([]);
                             } finally {
                               setSearching(false);
                             }
                           }, 250);
                         }}
                         onFocus={() => setActiveRow(idx)}
                         onBlur={() => {
                           // Hide suggestions shortly after blur to allow click
                           setTimeout(() => { setActiveRow((cur) => cur === idx ? null : cur); }, 150);
                         }}
                         style={{ width: 220 }}
                       />
                       {activeRow === idx && (suggestions.length > 0 || searching) && (
                         <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10, background: '#fff', border: '1px solid #ddd', borderRadius: 6, boxShadow: '0 2px 8px rgba(0,0,0,0.12)', maxHeight: 180, overflowY: 'auto' }}>
                           {searching && <div style={{ padding: 8, fontSize: 12 }} className="muted">در حال جستجو...</div>}
                           {!searching && suggestions.map(s => (
                             <div key={s._id} style={{ padding: '8px 10px', cursor: 'pointer' }} onMouseDown={(ev) => ev.preventDefault()} onClick={() => {
                               setItems(prev => prev.map((p, i) => i === idx ? { ...p, product: s._id } : p));
                               setItemInput(prev => prev.map((p, i) => i === idx ? s.name : p));
                               setSuggestions([]);
                               setActiveRow(null);
                             }}>
                               <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                 <span>{s.name}</span>
                                 <span className="muted" style={{ fontSize: 12 }}>{s.category || ''}</span>
                               </div>
                             </div>
                           ))}
                           {!searching && suggestions.length === 0 && (itemInput[idx]?.trim()?.length || 0) > 0 && (
                             <div style={{ padding: 8, fontSize: 12 }} className="muted">نتیجه‌ای یافت نشد</div>
                           )}
                         </div>
                       )}
                     </div>
                  </td>
                  <td>
                    <input type="number" min={1} value={it.quantity ?? ''} onChange={(e) => setItems(prev => prev.map((p, i) => i === idx ? { ...p, quantity: Number(e.target.value) } : p))} style={{ width: 120 }} />
                  </td>
                  <td>
                    <input type="number" min={0} value={it.unitPrice ?? ''} onChange={(e) => setItems(prev => prev.map((p, i) => i === idx ? { ...p, unitPrice: Number(e.target.value) } : p))} style={{ width: 140 }} />
                  </td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => removeItemRow(idx)}>حذف ردیف</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* حذف datalist برای جلوگیری از رندر همه محصولات در لیست بزرگ */}
        <div style={{ marginTop: 8 }}>
          <button className="btn btn-secondary" onClick={addItemRow}>افزودن ردیف</button>
        </div>
      </div>

      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>تأمین‌کننده</th>
              <th>وضعیت</th>
              <th>تعداد اقلام</th>
              <th>هزینه کل</th>
              <th>تاریخ ثبت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <React.Fragment key={o._id}>
                <tr>
                  <td>{o.supplier}</td>
                  <td>
                    <StatusStepper status={o.status} />
                  </td>
                  <td>{Array.isArray(o.items) ? o.items.length : 0}</td>
                  <td>{typeof o.totalCost === 'number' ? o.totalCost.toLocaleString('fa-IR') : '-'}</td>
                  <td>{o.createdAt ? new Date(o.createdAt).toLocaleString('fa-IR') : '-'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <select value={o.status} onChange={(e) => updateStatus(o._id, e.target.value as PurchaseOrderDTO['status'])} disabled={!isAdmin || nextStatuses[o.status].length === 0}>
                        {[o.status, ...nextStatuses[o.status]].map((key) => (
                          <option key={key} value={key}>{statuses[key as PurchaseOrderDTO['status']]}</option>
                        ))}
                      </select>
                      <button className="btn btn-success btn-sm" onClick={() => { if (confirm('دریافت کامل سفارش تایید می‌شود؟')) receiveOrder(o._id); }} disabled={!isAdmin || !canFullReceive(o.status)}>دریافت کامل</button>
                  </div>
                </td>
              </tr>
              <tr>
                <td colSpan={6}>
                    <div className="data-table-container" style={{ marginTop: 8 }}>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>محصول</th>
                            <th>مقدار سفارش</th>
                            <th>دریافت‌شده</th>
                            <th>باقی‌مانده</th>
                            <th>دریافت جزئی</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(o.items || []).map((it) => {
                            const remaining = Math.max(0, Number(it.quantity || 0) - Number(it.receivedQuantity || 0));
                            return (
                              <tr key={`${o._id}-${it.product._id}`}>
                                <td>{it.product?.name || '-'}</td>
                                <td>{it.quantity}</td>
                                <td>{it.receivedQuantity ?? 0}</td>
                                <td>{remaining}</td>
                                <td>
                                  <input type="number" min={0} max={remaining} value={receiving[it.product._id] ?? ''} onChange={(e) => setReceiveQty(it.product._id, Number(e.target.value))} style={{ width: 120 }} disabled={!isAdmin || !canPartialReceive(o.status) || remaining <= 0} />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <button className="btn btn-primary btn-sm" onClick={() => submitPartialReceive(o._id)} disabled={!isAdmin || !canPartialReceive(o.status)}>ثبت دریافت جزئی</button>
                    </div>
                    {Array.isArray(o.statusHistory) && o.statusHistory.length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <div className="data-table-container">
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>وضعیت</th>
                                <th>زمان</th>
                                <th>کاربر</th>
                              </tr>
                            </thead>
                            <tbody>
                              {o.statusHistory.map((h, idx) => (
                                <tr key={`${o._id}-hist-${idx}`}>
                                  <td>{statuses[h.status]}</td>
                                  <td>{h.changedAt ? new Date(h.changedAt).toLocaleString('fa-IR') : '-'}</td>
                                  <td>{(h as any)?.changedBy?.name || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {toast && (
        <div style={{ position: 'fixed', bottom: 20, left: 20, padding: '10px 14px', borderRadius: 8, background: toast.type === 'success' ? '#e6f7e6' : '#ffecec', border: '1px solid #ddd', boxShadow: '0 2px 6px rgba(0,0,0,0.1)' }}>
          <strong style={{ marginInlineEnd: 8 }}>{toast.type === 'success' ? 'موفق' : 'خطا'}:</strong>
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
};

export default SupplierOrders;
