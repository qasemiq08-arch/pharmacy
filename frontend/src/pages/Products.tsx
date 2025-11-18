import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { iranDrugService } from '../services/iranDrugService';
import type { IranDrug } from '../services/iranDrugService';

const Products: React.FC = () => {
  const [products, setProducts] = useState<IranDrug[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [dosageForm, setDosageForm] = useState('');
  const [administrationRoute, setAdministrationRoute] = useState('');
  const [supplier, setSupplier] = useState('');
  const [genericCode, setGenericCode] = useState('');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [useMV, setUseMV] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const { data, pagination } = await iranDrugService.searchIranDrugsWithMeta({
          limit: 200,
          page: 1,
          q: searchTerm,
          dosageForm,
          administrationRoute,
          supplier,
          genericCode,
          useMV,
        });
        setProducts(data);
        setPage(1);
        setHasMore((pagination?.pages || 1) > 1);
      } catch (error) {
        console.error('Error fetching IranDrugs:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const { data, pagination } = await iranDrugService.searchIranDrugsWithMeta({
          limit: 200,
          page: 1,
          q: searchTerm,
          dosageForm,
          administrationRoute,
          supplier,
          genericCode,
          useMV,
        });
        setProducts(data);
        setPage(1);
        setHasMore((pagination?.pages || 1) > 1);
      } catch (error) {
        console.error('Error searching IranDrugs:', error);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm, dosageForm, administrationRoute, supplier, genericCode, useMV]);

  const loadMore = async () => {
    const nextPage = page + 1;
    setLoading(true);
    try {
      const { data, pagination } = await iranDrugService.searchIranDrugsWithMeta({
        limit: 200,
        page: nextPage,
        q: searchTerm,
        dosageForm,
        administrationRoute,
        supplier,
        genericCode,
        useMV,
      });
      setProducts((prev) => [...prev, ...data]);
      setPage(nextPage);
      setHasMore(nextPage < (pagination?.pages || 1));
    } catch (error) {
      console.error('Error loading more IranDrugs:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products
    .sort((a, b) => {
      const nameA = (a.brandNameFa || a.genericName || '').toString();
      const nameB = (b.brandNameFa || b.genericName || '').toString();
      switch (sortBy) {
        case 'name':
          return nameA.localeCompare(nameB, 'fa');
        case 'price':
          return (a.price || 0) - (b.price || 0);
        case 'stock':
          return (a.stock || 0) - (b.stock || 0);
        default:
          return 0;
      }
    });

  // Read-only dataset; no delete/edit actions for IranDrugs

  const getStockStatus = (stock: number, minStock: number) => {
    if (stock <= 0) return { class: 'out-of-stock', text: 'ناموجود' };
    if (stock <= minStock) return { class: 'low-stock', text: 'کمبود' };
    return { class: 'in-stock', text: 'موجود' };
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
  };

  if (loading) {
    return (
      <div className="products-container">
        <div className="loading">در حال بارگذاری...</div>
      </div>
    );
  }

  return (
    <div className="products-container">
      <div className="products-header">
        <h1>فهرست داروها (IranDrugs)</h1>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <input
            type="text"
            placeholder="جستجوی نام ژنریک/برند/تامین‌کننده..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filter-group">
          <input
            type="text"
            placeholder="فرم دارویی (مثلاً Tablet, Syrup)"
            value={dosageForm}
            onChange={(e) => setDosageForm(e.target.value)}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <input
            type="text"
            placeholder="راه مصرف (مثلاً Oral, IV)"
            value={administrationRoute}
            onChange={(e) => setAdministrationRoute(e.target.value)}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <input
            type="text"
            placeholder="تامین‌کننده"
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <input
            type="text"
            placeholder="کد ژنریک"
            value={genericCode}
            onChange={(e) => setGenericCode(e.target.value)}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={useMV} onChange={(e) => setUseMV(e.target.checked)} />
            استفاده از MV (Materialized View)
          </label>
        </div>
        <div className="filter-group">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="filter-select"
          >
            <option value="name">مرتب‌سازی بر اساس نام</option>
            <option value="price">مرتب‌سازی بر اساس قیمت</option>
            <option value="stock">مرتب‌سازی بر اساس موجودی</option>
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="products-table-container">
        {filteredProducts.length === 0 ? (
          <div className="no-products">
            <i className="fas fa-box-open"></i>
            <p>محصولی یافت نشد</p>
          </div>
        ) : (
          <table className="products-table">
            <thead>
              <tr>
                <th>نام دارو</th>
                <th>نام ژنریک</th>
                <th>تامین‌کننده</th>
                <th>قیمت</th>
                <th>موجودی</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => {
                const stock = product.stock || 0;
                const threshold = 10;
                const stockStatus = getStockStatus(stock, threshold);
                return (
                  <tr key={product.id} className={stockStatus.class}>
                    <td className="product-name">
                      <div className="product-info">
                        <h4>{product.brandNameFa || product.genericName}</h4>
                      </div>
                    </td>
                    <td>{product.genericName}</td>
                    <td>{product.supplier || '-'}</td>
                    <td className="price">{formatCurrency(product.price || 0)}</td>
                    <td className="stock">
                      <span className={`stock-badge ${stockStatus.class}`}>
                        {stock} - {stockStatus.text}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
        {hasMore && (
          <button className="btn btn-primary" onClick={loadMore} disabled={loading}>
            {loading ? '...' : 'بارگذاری بیشتر'}
          </button>
        )}
      </div>
    </div>
  );
};

export default Products;
