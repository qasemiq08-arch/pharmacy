import React, { useState, useEffect, useContext, useMemo, useCallback, useTransition, useDeferredValue } from 'react';
import cartService, { type ShoppingCart, type CartItem } from '../services/cartService';
import { iranDrugService, type IranDrug } from '../services/iranDrugService';
import { AuthContext } from '../context/AuthContext';
import '../styles/OnlinePharmacy.css';

const OnlinePharmacy: React.FC = () => {
  const [drugs, setDrugs] = useState<IranDrug[]>([]);
  const [cart, setCart] = useState<ShoppingCart | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [brandTerm, setBrandTerm] = useState('');
  const [dosageForm, setDosageForm] = useState('');
  const [administrationRoute, setAdministrationRoute] = useState('');
  const [supplier, setSupplier] = useState('');
  const [genericCode, setGenericCode] = useState('');
  const [minPrice, setMinPrice] = useState<number | ''>('');
  const [maxPrice, setMaxPrice] = useState<number | ''>('');
  const [matchExact, setMatchExact] = useState(false);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [isPending, startTransition] = useTransition();
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const deferredBrandTerm = useDeferredValue(brandTerm);
  const auth = useContext(AuthContext);
  const user = auth?.user;

  useEffect(() => {
    const fetchDrugsAndCart = async () => {
      try {
        setInitialLoading(true);
        const [{ data }, cartData] = await Promise.all([
          iranDrugService.searchIranDrugsWithMeta({ limit: 200, page: 1 }),
          cartService.getActiveCart(),
        ]);
        setDrugs(Array.isArray(data) ? data : []);
        setCart(cartData);
      } catch (err) {
        setError('Failed to fetch data. Please try again later.');
        console.error(err);
      } finally {
        setInitialLoading(false);
      }
    };

    fetchDrugsAndCart();
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        setIsSearching(true);
        const combinedQ = `${searchTerm} ${brandTerm}`.trim();
        const fields = 'genericNameFa,genericName,brandNameFa,brandName,supplier';
        const { data } = await iranDrugService.searchIranDrugsWithMeta({
          limit: 200,
          page: 1,
          q: combinedQ || undefined,
          fields,
          dosageForm: dosageForm || undefined,
          administrationRoute: administrationRoute || undefined,
          supplier: supplier || undefined,
          genericCode: genericCode || undefined,
          useMV: true,
        });
        setDrugs(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm, brandTerm, dosageForm, administrationRoute, supplier, genericCode]);

  // توابع کمکی برای فیلتر متن با پوشش کاراکترهای خاص و حساسیت به حروف
  const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const makeText = (v: unknown) => (v == null ? '' : String(v));
  const matchText = (value: string, query: string, exact: boolean, sensitive: boolean) => {
    if (!query) return true;
    const v = sensitive ? value : value.toLowerCase();
    const q = sensitive ? query : query.toLowerCase();
    if (exact) return v === q;
    try {
      const re = new RegExp(escapeRegExp(q));
      return re.test(v);
    } catch {
      return v.includes(q);
    }
  };

  // محاسبه نتایج فیلتر شده؛ فقط گرید محصولات با تغییر این مقدار رندر می‌شود
  const filteredDrugs = useMemo(() => {
    let base = drugs;
    // فیلتر متن ترکیبی روی نام‌ها و تامین‌کننده
    const combinedQ = `${deferredSearchTerm} ${deferredBrandTerm}`.trim();
    if (combinedQ) {
      base = base.filter((d) => {
        const fields = [
          makeText(d.genericNameFa),
          makeText(d.genericName),
          makeText((d as any).brandNameFa),
          makeText((d as any).brandName),
          makeText((d as any).supplier),
        ];
        return fields.some((f) => matchText(f, combinedQ, matchExact, caseSensitive));
      });
    }
    // فیلترهای فیلدی (فرم، مسیر، تامین‌کننده، کد ژنریک)
    if (dosageForm) {
      base = base.filter((d) => matchText(makeText((d as any).dosageForm || ''), dosageForm, matchExact, caseSensitive));
    }
    if (administrationRoute) {
      base = base.filter((d) => matchText(makeText((d as any).administrationRoute || ''), administrationRoute, matchExact, caseSensitive));
    }
    if (supplier) {
      base = base.filter((d) => matchText(makeText((d as any).supplier || ''), supplier, matchExact, caseSensitive));
    }
    if (genericCode) {
      base = base.filter((d) => matchText(makeText((d as any).genericCode || ''), genericCode, true /* exact by default for codes */, caseSensitive));
    }
    // فیلتر قیمت سمت کلاینت
    if (minPrice !== '' || maxPrice !== '') {
      base = base.filter((d) => {
        const price = Number((d as any).price || 0);
        const minOk = minPrice === '' ? true : price >= Number(minPrice);
        const maxOk = maxPrice === '' ? true : price <= Number(maxPrice);
        return minOk && maxOk;
      });
    }
    return base;
  }, [drugs, deferredSearchTerm, deferredBrandTerm, dosageForm, administrationRoute, supplier, genericCode, minPrice, maxPrice, matchExact, caseSensitive]);

  // هندلرهای ورودی با انتقال غیرهمزمان برای جلوگیری از رندرهای غیرضروری
  const onChangeSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; setSearchTerm(v);
  }, []);
  const onChangeBrand = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; setBrandTerm(v);
  }, []);
  const onChangeDosage = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; setDosageForm(v);
  }, []);
  const onChangeRoute = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; setAdministrationRoute(v);
  }, []);
  const onChangeSupplier = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; setSupplier(v);
  }, []);
  const onChangeGenericCode = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; setGenericCode(v);
  }, []);
  const onChangeMinPrice = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; const num = v === '' ? '' : Number(v); setMinPrice(num);
  }, []);
  const onChangeMaxPrice = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value; const num = v === '' ? '' : Number(v); setMaxPrice(num);
  }, []);
  const onToggleExact = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.checked; setMatchExact(v);
  }, []);
  const onToggleCaseSensitive = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.checked; setCaseSensitive(v);
  }, []);

  const handleAddToCart = async (drug: IranDrug) => {
    // فعلاً افزودن به سبد غیرفعال است؛ نیازمند نگاشت به Product در بک‌اند
    setError('برای سفارش آنلاین، ابتدا محصول فروشگاهی از این دارو باید تعریف شود.');
  };

  const handleUpdateQuantity = async (itemId: number, quantity: number) => {
    if (quantity <= 0) {
      await handleRemoveFromCart(itemId);
      return;
    }
    try {
      await cartService.updateCartItem(itemId, { quantity });
      const updatedCart = await cartService.getActiveCart();
      setCart(updatedCart);
    } catch (error) {
      console.error('Failed to update quantity', error);
      setError('Could not update item quantity.');
    }
  };

  const handleRemoveFromCart = async (itemId: number) => {
    try {
      await cartService.removeFromCart(itemId);
      const updatedCart = await cartService.getActiveCart();
      setCart(updatedCart);
    } catch (error) {
      console.error('Failed to remove item', error);
      setError('Could not remove item from cart.');
    }
  };

  const getTotalCartItems = () => {
    return cart?.CartItems?.reduce((total, item) => total + item.quantity, 0) || 0;
  };

  if (initialLoading) {
    return <div className="loading-spinner">در حال بارگذاری...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  return (
    <div className="online-pharmacy-page" lang="fa" dir="rtl">
      <aside className="pharmacy-sidebar">
        <h3>دسته‌بندی‌ها</h3>
        <ul>
          <li>مسکن‌ها</li>
          <li>آنتی‌بیوتیک‌ها</li>
          <li>ویتامین‌ها</li>
          <li>مکمل‌ها</li>
        </ul>
      </aside>
      <main className="pharmacy-main-content">
        <div className="filters-section">
          <input type="text" placeholder="جستجو کلی (نام ژنریک/برند/تامین‌کننده)" aria-label="جستجوی کلی" value={searchTerm} onChange={onChangeSearch} />
          <input type="text" placeholder="فقط برند (فارسی/انگلیسی)" aria-label="فیلتر برند" value={brandTerm} onChange={onChangeBrand} />
          <input type="text" placeholder="فرم دارویی (Tablet, Syrup, ...)" aria-label="فیلتر فرم دارویی" value={dosageForm} onChange={onChangeDosage} />
          <input type="text" placeholder="راه مصرف (Oral, IV, ...)" aria-label="فیلتر راه مصرف" value={administrationRoute} onChange={onChangeRoute} />
          <input type="text" placeholder="تامین‌کننده" aria-label="فیلتر تامین‌کننده" value={supplier} onChange={onChangeSupplier} />
          <input type="text" placeholder="کد ژنریک" aria-label="فیلتر کد ژنریک" value={genericCode} onChange={onChangeGenericCode} />
          <input type="number" placeholder="حداقل قیمت" aria-label="حداقل قیمت" value={minPrice} onChange={onChangeMinPrice} />
          <input type="number" placeholder="حداکثر قیمت" aria-label="حداکثر قیمت" value={maxPrice} onChange={onChangeMaxPrice} />
          <label className="filter-toggle"><input type="checkbox" checked={matchExact} onChange={onToggleExact} /> تطابق دقیق</label>
          <label className="filter-toggle"><input type="checkbox" checked={caseSensitive} onChange={onToggleCaseSensitive} /> حساس به حروف</label>
          {isSearching && <span className="muted" aria-live="polite">در حال جستجو…</span>}
        </div>
        <div className="product-grid">
          {isSearching && (
            <div className="grid-searching" role="status" aria-live="polite" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px' }}>
              <svg width="16" height="16" viewBox="0 0 50 50" aria-hidden="true">
                <circle cx="25" cy="25" r="20" stroke="currentColor" strokeWidth="4" fill="none" opacity="0.2" />
                <circle cx="25" cy="25" r="20" stroke="currentColor" strokeWidth="4" fill="none" strokeDasharray="31.4 31.4">
                  <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="0.8s" repeatCount="indefinite" />
                </circle>
              </svg>
              <span className="muted">در حال جستجو…</span>
            </div>
          )}
          {filteredDrugs.map((drug) => (
            <div key={drug.id} className="product-card">
              <img
                src={'/default-drug-image.png'}
                alt={drug.brandNameFa || drug.genericNameFa || drug.genericName || 'دارو'}
                className="product-image"
                loading="lazy"
              />
              <div className="product-card-body">
                <h4 className="product-name">{drug.brandNameFa || drug.genericNameFa || drug.genericName}</h4>
                <p className="product-price">{Number(drug.price || 0).toFixed(0)} تومان</p>
                <p className="product-stock">{Number(drug.stock || 0) > 0 ? `${drug.stock} در انبار` : 'ناموجود'}</p>
                {drug.dosageForm && <p className="muted">شکل دارویی: {drug.dosageForm}</p>}
                {drug.administrationRoute && <p className="muted">راه مصرف: {drug.administrationRoute}</p>}
              </div>
              <div className="product-card-footer">
                <button
                  className="btn btn-secondary add-to-cart-btn"
                  onClick={() => handleAddToCart(drug)}
                  disabled={Number(drug.stock || 0) === 0}
                  title="برای سفارش آنلاین لازم است این دارو به عنوان محصول فروشگاهی ثبت شود"
                >
                  {Number(drug.stock || 0) === 0 ? 'ناموجود' : 'افزودن به سبد (غیرفعال)'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
      <button className="floating-cart-btn" aria-label="باز کردن سبد خرید" onClick={() => setIsCartOpen(true)}>
        <span>🛒</span>
        <span className="cart-item-count">{getTotalCartItems()}</span>
      </button>

      {/* Side Panel Cart using design system */}
      {isCartOpen && (
        <>
          <div className="overlay" onClick={() => setIsCartOpen(false)} />
          <div className={`side-panel ${isCartOpen ? 'open' : ''}`} aria-labelledby="cart-title" role="dialog">
            <div className="side-panel-header">
              <h3 id="cart-title">سبد خرید</h3>
              <button className="btn" onClick={() => setIsCartOpen(false)} aria-label="بستن سبد خرید">✕</button>
            </div>
            <div className="side-panel-body">
              {cart?.CartItems?.length === 0 ? (
                <p>سبد خرید شما خالی است.</p>
              ) : (
                cart?.CartItems?.map((item: CartItem) => (
                  <div key={item.id} className="cart-item">
                    <div className="cart-item-details">
                      <span className="cart-item-name">{item.Product?.name}</span>
                      <div className="quantity-controls">
                        <button className="btn" onClick={() => handleUpdateQuantity(item.id!, item.quantity - 1)}>-</button>
                        <span>{item.quantity}</span>
                        <button className="btn" onClick={() => handleUpdateQuantity(item.id!, item.quantity + 1)}>+</button>
                      </div>
                    </div>
                    <div className="cart-item-price-section">
                      <span className="cart-item-price">{(item.totalPrice).toFixed(2)} تومان</span>
                      <button className="remove-item-btn btn" onClick={() => handleRemoveFromCart(item.id!)}>حذف</button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="side-panel-footer cart-footer">
              <h4>جمع کل: {cart?.totalAmount.toFixed(2) || '0.00'} تومان</h4>
              <button
                className="btn btn-primary checkout-btn"
                disabled={!cart || !cart.CartItems || cart.CartItems.length === 0}
              >
                ادامه جهت تسویه حساب
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default OnlinePharmacy;

