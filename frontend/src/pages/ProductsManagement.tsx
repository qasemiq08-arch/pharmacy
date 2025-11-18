import React, { useEffect, useState } from 'react';
import { productService, type Product } from '../services/productService';

const emptyProduct: Omit<Product, '_id'> = {
  name: '',
  description: '',
  price: 0,
  stock: 0,
  lowStock: 0,
  category: '',
  supplier: '',
  barcode: '',
  expiryDate: '',
  batchNumber: '',
};

const ProductsManagement: React.FC = () => {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [newProduct, setNewProduct] = useState<Omit<Product, '_id'>>(emptyProduct);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editProduct, setEditProduct] = useState<Partial<Product>>({});

  const load = async (q?: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = q && q.trim().length > 0 ? await productService.searchProducts(q.trim()) : await productService.getProducts();
      setItems(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err?.message || 'خطا در دریافت محصولات');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await productService.createProduct({
        ...newProduct,
        description: newProduct.description || '',
      });
      setItems((prev) => [created, ...prev]);
      setNewProduct(emptyProduct);
    } catch (err: any) {
      setError(err?.message || 'ایجاد محصول با خطا مواجه شد');
    }
  };

  const startEdit = (p: Product) => {
    setEditingId(p._id || '');
    setEditProduct({ ...p });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditProduct({});
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setError(null);
    try {
      const updated = await productService.updateProduct(editingId, {
        name: editProduct.name,
        description: editProduct.description,
        price: editProduct.price,
        stock: editProduct.stock,
        lowStock: editProduct.lowStock,
        category: editProduct.category,
        supplier: editProduct.supplier,
        barcode: editProduct.barcode,
        expiryDate: editProduct.expiryDate,
        batchNumber: editProduct.batchNumber,
      });
      setItems((prev) => prev.map((it) => (it._id === editingId ? updated : it)));
      cancelEdit();
    } catch (err: any) {
      setError(err?.message || 'ویرایش محصول با خطا مواجه شد');
    }
  };

  const remove = async (id?: string) => {
    if (!id) return;
    if (!window.confirm('حذف این محصول تایید می‌شود؟')) return;
    setError(null);
    try {
      await productService.deleteProduct(id);
      setItems((prev) => prev.filter((it) => it._id !== id));
    } catch (err: any) {
      setError(err?.message || 'حذف محصول با خطا مواجه شد');
    }
  };

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load(query);
  };

  return (
    <div className="products-container">
      <div className="products-header">
        <h1>مدیریت محصولات داخلی</h1>
      </div>

      {error && <div className="error" style={{ color: 'red', marginBottom: 12 }}>{error}</div>}

      {/* Search */}
      <form onSubmit={onSearch} className="filters-section" style={{ gap: 8 }}>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجوی نام"
          className="search-input"
        />
        <button type="submit" className="btn btn-primary">جستجو</button>
        <button type="button" className="btn" onClick={() => { setQuery(''); load(); }}>پاک‌سازی</button>
      </form>

      {/* Create */}
      <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, margin: '16px 0' }}>
        <input type="text" required placeholder="نام" value={newProduct.name} onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })} />
        <input type="number" required placeholder="قیمت" value={newProduct.price} onChange={(e) => setNewProduct({ ...newProduct, price: Number(e.target.value) })} />
        <input type="number" required placeholder="موجودی" value={newProduct.stock} onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })} />
        <input type="number" required placeholder="آستانه کمبود" value={newProduct.lowStock} onChange={(e) => setNewProduct({ ...newProduct, lowStock: Number(e.target.value) })} />
        <input type="text" placeholder="دسته‌بندی" value={newProduct.category} onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })} />
        <input type="text" placeholder="تامین‌کننده" value={newProduct.supplier} onChange={(e) => setNewProduct({ ...newProduct, supplier: e.target.value })} />
        <input type="text" placeholder="بارکد" value={newProduct.barcode || ''} onChange={(e) => setNewProduct({ ...newProduct, barcode: e.target.value })} />
        <button type="submit" className="btn btn-success">افزودن محصول</button>
      </form>

      {/* Table */}
      <div className="products-table-container">
        {loading ? (
          <div className="loading">در حال بارگذاری...</div>
        ) : items.length === 0 ? (
          <div className="no-products">
            <i className="fas fa-box-open"></i>
            <p>محصولی یافت نشد</p>
          </div>
        ) : (
          <table className="products-table">
            <thead>
              <tr>
                <th>نام</th>
                <th>قیمت</th>
                <th>موجودی</th>
                <th>آستانه کمبود</th>
                <th>دسته‌بندی</th>
                <th>تامین‌کننده</th>
                <th>اقدامات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p._id || p.name}>
                  <td>
                    {editingId === p._id ? (
                      <input type="text" value={editProduct.name || ''} onChange={(e) => setEditProduct({ ...editProduct, name: e.target.value })} />
                    ) : (
                      p.name
                    )}
                  </td>
                  <td>
                    {editingId === p._id ? (
                      <input type="number" value={editProduct.price || 0} onChange={(e) => setEditProduct({ ...editProduct, price: Number(e.target.value) })} />
                    ) : (
                      p.price
                    )}
                  </td>
                  <td>
                    {editingId === p._id ? (
                      <input type="number" value={editProduct.stock || 0} onChange={(e) => setEditProduct({ ...editProduct, stock: Number(e.target.value) })} />
                    ) : (
                      p.stock
                    )}
                  </td>
                  <td>
                    {editingId === p._id ? (
                      <input type="number" value={editProduct.lowStock || 0} onChange={(e) => setEditProduct({ ...editProduct, lowStock: Number(e.target.value) })} />
                    ) : (
                      p.lowStock
                    )}
                  </td>
                  <td>
                    {editingId === p._id ? (
                      <input type="text" value={editProduct.category || ''} onChange={(e) => setEditProduct({ ...editProduct, category: e.target.value })} />
                    ) : (
                      p.category
                    )}
                  </td>
                  <td>
                    {editingId === p._id ? (
                      <input type="text" value={editProduct.supplier || ''} onChange={(e) => setEditProduct({ ...editProduct, supplier: e.target.value })} />
                    ) : (
                      p.supplier
                    )}
                  </td>
                  <td style={{ display: 'flex', gap: 8 }}>
                    {editingId === p._id ? (
                      <>
                        <button className="btn btn-success" onClick={saveEdit}>ذخیره</button>
                        <button className="btn" onClick={cancelEdit}>انصراف</button>
                      </>
                    ) : (
                      <>
                        <button className="btn" onClick={() => startEdit(p)}>ویرایش</button>
                        <button className="btn btn-danger" onClick={() => remove(p._id)}>حذف</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ProductsManagement;
