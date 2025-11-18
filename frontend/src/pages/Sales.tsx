import React, { useState, useEffect, useRef } from 'react';
import { salesService } from '../services/salesService';
import { iranDrugService } from '../services/iranDrugService';
import type { IranDrug } from '../services/iranDrugService';
 

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

const Sales: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [genericTerm, setGenericTerm] = useState('');
  const [barcode, setBarcode] = useState('');
  const [searchResults, setSearchResults] = useState<IranDrug[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState({ name: '', phone: '' });
  const [saleMode, setSaleMode] = useState<'otc' | 'rx'>('rx');
  const [rxCoverage, setRxCoverage] = useState<'insured' | 'cash'>('insured');
  const [insuranceProvider, setInsuranceProvider] = useState<string>('');
  const [insuranceShare, setInsuranceShare] = useState<number>(0);
  const [patientShare, setPatientShare] = useState<number>(0);
  const [prescriptionId, setPrescriptionId] = useState<string>('');
  const [autoCalcInsurance, setAutoCalcInsurance] = useState<boolean>(true);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [techFeeRx, setTechFeeRx] = useState<number>(20000);
  const [techFeeOtc, setTechFeeOtc] = useState<number>(10000);
  const [nationalId, setNationalId] = useState<string>('');
  const [trackingCode, setTrackingCode] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const receiptRef = useRef<HTMLDivElement>(null);
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState<number>(0);
  const [newItemQty, setNewItemQty] = useState<number>(1);

  useEffect(() => {
    const searchProducts = async () => {
      if (!searchTerm && !genericTerm && !barcode) {
        setSearchResults([]);
        return;
      }

      setLoading(true);
      try {
        const fields = 'brandNameFa,genericName,genericNameFa,brandName,supplier,genericCode,dosageForm,administrationRoute';
        const qParts: string[] = [];
        if (searchTerm) qParts.push(searchTerm);
        if (genericTerm) qParts.push(genericTerm);
        const params: any = { q: qParts.join(' '), fields, limit: 200 };
        if (barcode) params.genericCode = barcode.trim();

        const results = await iranDrugService.searchIranDrugs(params);
        setSearchResults(results);
        setError('');
      } catch (err: any) {
        console.error('Error searching products:', err);
        setError('خطا در جستجوی محصولات');
        setSearchResults([]);
      } finally {
        setLoading(false);
      }
    };

    // SharedSearch already debounces, so trigger immediately
    searchProducts();
  }, [searchTerm, genericTerm, barcode]);

  useEffect(() => {
    if (!barcode) return;
    
    const searchByBarcode = async () => {
      try {
        const results = await iranDrugService.searchIranDrugs({ genericCode: barcode.trim(), limit: 200 });
        if (results && results.length > 0) {
          addToCart(results[0]);
        }
      } catch (err) {
        console.error('Error searching by barcode:', err);
      } finally {
        setBarcode('');
      }
    };
    
    searchByBarcode();
  }, [barcode]);

  const addToCart = (product: IranDrug) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id);
      if (existingItem) {
        return prevCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prevCart, { 
          id: product.id, 
          name: product.brandNameFa || product.genericName, 
          price: product.price || 0, 
          quantity: 1 
        }];
      }
    });
  };

  const addManualItem = () => {
    const name = newItemName.trim();
    const qty = Math.max(1, Number(newItemQty) || 1);
    const price = Math.max(0, Number(newItemPrice) || 0);
    if (!name) return;
    setCart(prev => [...prev, { id: Date.now(), name, price, quantity: qty }]);
    setNewItemName('');
    setNewItemPrice(0);
    setNewItemQty(1);
  };

  const updateQuantity = (id: number, quantity: number) => {
    if (quantity <= 0) {
      setCart(cart.filter(item => item.id !== id));
    } else {
      setCart(cart.map(item => (item.id === id ? { ...item, quantity } : item)));
    }
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const [payments, setPayments] = useState({ cash: 0, card: 0, credit: 0 });
  const paymentSum = payments.cash + payments.card;

  useEffect(() => {
    const technicalFee = saleMode === 'rx' ? techFeeRx : techFeeOtc;
    const grandTotal = total + technicalFee;
    if (saleMode === 'otc') {
      setInsuranceProvider('');
      setInsuranceShare(0);
      setPatientShare(grandTotal);
      return;
    }
    if (rxCoverage === 'cash') {
      setInsuranceProvider('');
      setInsuranceShare(0);
      setPatientShare(grandTotal);
      return;
    }
    if (autoCalcInsurance) {
      const map: Record<string, number> = { 'تامین اجتماعی': 0.7, 'سلامت': 0.9, 'نیروهای مسلح': 0.85 };
      const percent = insuranceProvider ? (map[insuranceProvider] ?? 0.7) : 0;
      const ins = Math.min(total, Math.round(total * percent));
      setInsuranceShare(ins);
      setPatientShare(Math.max(0, (total - ins) + technicalFee));
    }
  }, [saleMode, rxCoverage, insuranceProvider, total, autoCalcInsurance, insuranceShare, techFeeRx, techFeeOtc]);

  const handleCheckout = async () => {
    const technicalFee = saleMode === 'rx' ? techFeeRx : techFeeOtc;
    const grandTotal = total + technicalFee;
    const patientPayable = saleMode === 'rx' && rxCoverage === 'insured' ? (autoCalcInsurance ? Math.max(0, (total - (insuranceShare || 0)) + technicalFee) : patientShare) : grandTotal;
    const errs: string[] = [];
    if (saleMode === 'rx') {
      if (rxCoverage === 'insured') {
        if (!insuranceProvider) errs.push('انتخاب بیمه پایه الزامی است');
        if (!nationalId.trim()) errs.push('شماره ملی بیمار الزامی است');
        if (!trackingCode.trim()) errs.push('کد رهگیری نسخه الزامی است');
      }
    }
    if (paymentSum !== patientPayable) errs.push('مجموع پرداخت‌ها باید برابر با مبلغ پرداختی بیمار باشد');
    setFormErrors(errs);
    if (errs.length > 0) return;

    const products = cart.map(ci => ({ product: ci.id, quantity: ci.quantity }));
    const saleData = {
      products,
      total: grandTotal,
      totalItems: total,
      technicalFee,
      payments,
      saleMode,
      rxCoverage,
      insuranceProvider: rxCoverage === 'insured' ? (insuranceProvider || undefined) : undefined,
      insuranceShare: rxCoverage === 'insured' ? insuranceShare : 0,
      patientShare: patientPayable,
      // شماره نسخه حذف شده است
      nationalId: saleMode === 'rx' && rxCoverage === 'insured' ? nationalId : undefined,
      trackingCode: saleMode === 'rx' && rxCoverage === 'insured' ? trackingCode : undefined,
    };

    try {
      setLoading(true);
      const response = await salesService.createSale(saleData);
      if (response.success) {
        alert('فروش با موفقیت ثبت شد!');
        // Clear the cart and reset form
        setCart([]);
        setCustomer({ name: '', phone: '' });
        setPayments({ cash: 0, card: 0, credit: 0 });
        setInsuranceProvider('');
        setInsuranceShare(0);
        setPatientShare(0);
        setPrescriptionId('');
      } else {
        alert('خطا در ثبت فروش: ' + (response as any).error);
      }
    } catch (e: any) {
      console.error('Error creating sale:', e);
      alert('خطا در ثبت فروش: ' + (e.message || 'خطای ناشناخته'));
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
  };

  const printReceipt = () => {
    const printContents = receiptRef.current?.innerHTML || '';
    const w = window.open('', 'PRINT', 'height=600,width=800');
    if (!w) return;
    w.document.write('<html><head><title>رسید فروش</title>');
    w.document.write('<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet" />');
    w.document.write('<style>body{font-family:\'Vazirmatn\', Tahoma, system-ui, Arial, sans-serif; padding:16px} .tot{margin-top:8px;font-weight:bold}</style>');
    w.document.write('</head><body>');
    w.document.write(printContents);
    w.document.write('</body></html>');
    w.document.close();
    w.focus();
    w.print();
    w.close();
  };

  return (
    <div className="sales-container">
      <div className="sales-main">
        <div className="customer-top">
          <h2>اطلاعات مشتری و نسخه</h2>
          <div className="mode-switch controls-row">
            <div className="segmented compact">
              <button className={saleMode === 'rx' ? 'active' : ''} onClick={() => { setSaleMode('rx'); setAutoCalcInsurance(true); }} title="با نسخه">
                <i className="fa-solid fa-file-medical"></i>
                <span className="label">نسخه</span>
              </button>
              <button className={saleMode === 'otc' ? 'active' : ''} onClick={() => { setSaleMode('otc'); setAutoCalcInsurance(true); }} title="بدون نسخه">
                <i className="fa-solid fa-bag-shopping"></i>
                <span className="label">بدون نسخه</span>
              </button>
            </div>
            {saleMode === 'rx' && (
              <div className="segmented compact">
                <button className={rxCoverage === 'insured' ? 'active' : ''} onClick={() => { setRxCoverage('insured'); setAutoCalcInsurance(true); }} title="بیمه‌ای">
                  <i className="fa-solid fa-shield-heart"></i>
                  <span className="label">بیمه‌ای</span>
                </button>
                <button className={rxCoverage === 'cash' ? 'active' : ''} onClick={() => { setRxCoverage('cash'); setAutoCalcInsurance(true); }} title="آزاد">
                  <i className="fa-solid fa-money-bill-wave"></i>
                  <span className="label">آزاد</span>
                </button>
              </div>
            )}
          </div>
          <div className="grid-2 compact">
            <input
              type="text"
              placeholder="نام مشتری"
              value={customer.name}
              onChange={e => setCustomer({ ...customer, name: e.target.value })}
            />
            <input
              type="text"
              placeholder="شماره تماس"
              value={customer.phone}
              onChange={e => setCustomer({ ...customer, phone: e.target.value })}
            />
          </div>
          {saleMode === 'rx' && (
            <div className="insurance">
              {rxCoverage === 'insured' && (
                <>
                  <div className="insurance-group">
                    <span className="label">بیمه پایه:</span>
                    <label><input type="radio" name="ins" checked={insuranceProvider === 'تامین اجتماعی'} onChange={() => setInsuranceProvider('تامین اجتماعی')} /> تامین اجتماعی</label>
                    <label><input type="radio" name="ins" checked={insuranceProvider === 'سلامت'} onChange={() => setInsuranceProvider('سلامت')} /> سلامت</label>
                    <label><input type="radio" name="ins" checked={insuranceProvider === 'نیروهای مسلح'} onChange={() => setInsuranceProvider('نیروهای مسلح')} /> نیروهای مسلح</label>
                  </div>
                  
                </>
              )}
              <div className="grid-2 compact">
                <div>
                  <input type="text" placeholder="شماره ملی بیمار" value={nationalId} onChange={e => setNationalId(e.target.value)} />
                </div>
                <div>
                  <input type="text" placeholder="کد رهگیری نسخه" value={trackingCode} onChange={e => setTrackingCode(e.target.value)} />
                </div>
              </div>
            </div>
          )}
          
          {formErrors.length > 0 && (
            <div className="error-list">
              {formErrors.map((err, idx) => (
                <div key={idx} className="error-item">{err}</div>
              ))}
            </div>
          )}
        </div>
        
        <div className="cart">
          <h2>سبد خرید</h2>
          <div className="grid-3 compact">
            <div>
              <label>نام محصول</label>
              <input type="text" placeholder="مثلاً آموکسی‌سیلین" value={newItemName} onChange={e => setNewItemName(e.target.value)} />
            </div>
            <div>
              <label>قیمت واحد</label>
              <input type="number" placeholder="مثلاً 25000" value={newItemPrice} onChange={e => setNewItemPrice(Number(e.target.value))} />
            </div>
            <div>
              <label>تعداد</label>
              <input type="number" placeholder="1" value={newItemQty} onChange={e => setNewItemQty(Number(e.target.value))} />
            </div>
          </div>
          <div className="controls-row">
            <button className="btn btn-primary" onClick={addManualItem} disabled={!newItemName.trim()}>افزودن به سبد</button>
          </div>
          {cart.length === 0 ? (
            <p>سبد خرید خالی است.</p>
          ) : (
            cart.map(item => (
              <div key={item.id} className="cart-item">
                <span>{item.name}</span>
                <input
                  type="number"
                  value={item.quantity}
                  onChange={e => updateQuantity(item.id, parseInt(e.target.value))}
                />
                <span>{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))
          )}
          <div className="cart-total">
            <div>جمع اقلام: {formatCurrency(total)}</div>
            <div>حق فنی: {formatCurrency(saleMode === 'rx' ? techFeeRx : techFeeOtc)}</div>
            <h3>مجموع کل: {formatCurrency((saleMode === 'rx' ? techFeeRx : techFeeOtc) + total)}</h3>
          </div>
          {saleMode === 'rx' && rxCoverage === 'insured' && (
            <div className="grid-2 compact">
              <div>
                <label>سهم بیمه</label>
                <input
                  type="number"
                  placeholder="مثلاً 50000"
                  value={insuranceShare}
                  onChange={e => { setAutoCalcInsurance(false); setInsuranceShare(Number(e.target.value)); }}
                />
              </div>
              <div>
                <label>سهم بیمار</label>
                <input
                  type="number"
                  placeholder="محاسبه اتوماتیک"
                  value={patientShare}
                  onChange={e => { setAutoCalcInsurance(false); setPatientShare(Number(e.target.value)); }}
                />
              </div>
            </div>
          )}
          <div className="grid-2 compact">
            <div>
              <label>حق فنی {saleMode === 'rx' ? 'نسخه' : 'فاکتور'}</label>
              {saleMode === 'rx' ? (
                <input type="number" value={techFeeRx} onChange={e => setTechFeeRx(Number(e.target.value))} />
              ) : (
                <input type="number" value={techFeeOtc} onChange={e => setTechFeeOtc(Number(e.target.value))} />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="sales-sidebar">

        <div className="payments">
          <h2>روش‌های پرداخت</h2>
          
          <div>
            <div>
              <label>نقدی</label>
              <input type="number" value={payments.cash} onChange={e => setPayments({ ...payments, cash: Number(e.target.value) })} />
            </div>
            <div>
              <label>کارتخوان</label>
              <input type="number" value={payments.card} onChange={e => setPayments({ ...payments, card: Number(e.target.value) })} />
            </div>
          </div>
            <p>جمع پرداخت: {formatCurrency(paymentSum)}</p>
            <p>مبلغ پرداختی بیمار: {formatCurrency(saleMode === 'rx' && rxCoverage === 'insured' ? (autoCalcInsurance ? Math.max(0, (total - (insuranceShare || 0)) + (saleMode === 'rx' ? techFeeRx : techFeeOtc)) : patientShare) : (total + (saleMode === 'rx' ? techFeeRx : techFeeOtc)))}</p>
          </div>
          <button className="btn btn-primary checkout-btn" onClick={handleCheckout} disabled={cart.length === 0 || loading}>
            {loading ? 'در حال ثبت...' : 'ثبت فروش'}
          </button>
          <button className="btn btn-primary checkout-btn" onClick={() => printReceipt()} disabled={cart.length === 0}>
            چاپ رسید
          </button>
        </div>

      <div style={{ display: 'none' }}>
        <div ref={receiptRef}>
          <h2>رسید فروش</h2>
          <p>مشتری: {customer.name} - {customer.phone}</p>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th>نام</th>
                <th>تعداد</th>
                <th>قیمت</th>
                <th>جمع</th>
              </tr>
            </thead>
            <tbody>
              {cart.map(ci => (
                <tr key={ci.id}>
                  <td>{ci.name}</td>
                  <td>{ci.quantity}</td>
                  <td>{formatCurrency(ci.price)}</td>
                  <td>{formatCurrency(ci.price * ci.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="tot">مجموع: {formatCurrency(total)}</div>
          <div>پرداخت‌ها: نقدی {formatCurrency(payments.cash)} | کارت {formatCurrency(payments.card)}</div>
          {insuranceProvider || insuranceShare || patientShare ? (
            <div>
              بیمه: {insuranceProvider || '—'} | سهم بیمه: {formatCurrency(insuranceShare)} | سهم بیمار: {formatCurrency(patientShare || Math.max(0, total - (insuranceShare || 0)))}
            </div>
          ) : null}
          <div>بارکد/کد رسید: 000000</div>
        </div>
      </div>
    </div>
  );
};


export default Sales;

