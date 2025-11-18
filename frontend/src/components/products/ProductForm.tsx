import React, { useState, useEffect } from 'react';

interface ProductFormProps {
  initialData?: any;
  onSubmit: (product: any) => Promise<void>;
  loading: boolean;
  error: string;
  isEditMode?: boolean;
}

const ProductForm: React.FC<ProductFormProps> = ({ initialData, onSubmit, loading, error, isEditMode = false }) => {
  const [product, setProduct] = useState({
    name: '',
    genericName: '',
    category: '',
    manufacturer: '',
    price: '',
    stock: '',
    minStock: '',
    expiryDate: '',
    batchNumber: '',
    description: ''
  });

  useEffect(() => {
    if (initialData) {
      // Format the expiryDate for the input field
      const formattedData = {
        ...initialData,
        expiryDate: initialData.expiryDate ? new Date(initialData.expiryDate).toISOString().split('T')[0] : ''
      };
      setProduct(formattedData);
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProduct({ ...product, [name]: value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(product);
  };

  return (
    <div className="add-product-container">
      <div className="add-product-card">
        <h1 className="title">{isEditMode ? 'ویرایش محصول' : 'افزودن محصول جدید'}</h1>
        {error && <p className="error-message">{error}</p>}
        <form onSubmit={handleSubmit} className="add-product-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">نام محصول</label>
              <input type="text" id="name" name="name" value={product.name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label htmlFor="genericName">نام ژنریک</label>
              <input type="text" id="genericName" name="genericName" value={product.genericName} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">دسته‌بندی</label>
              <select id="category" name="category" value={product.category} onChange={handleChange} required>
                <option value="">انتخاب کنید</option>
                <option value="مسکن">مسکن</option>
                <option value="آنتی‌بیوتیک">آنتی‌بیوتیک</option>
                <option value="ضدالتهاب">ضدالتهاب</option>
                <option value="قلبی">قلبی</option>
                <option value="دیابت">دیابت</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="manufacturer">شرکت سازنده</label>
              <input type="text" id="manufacturer" name="manufacturer" value={product.manufacturer} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price">قیمت (تومان)</label>
              <input type="number" id="price" name="price" value={product.price} onChange={handleChange} required min="0" />
            </div>
            <div className="form-group">
              <label htmlFor="stock">موجودی</label>
              <input type="number" id="stock" name="stock" value={product.stock} onChange={handleChange} required min="0" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="minStock">حداقل موجودی</label>
              <input type="number" id="minStock" name="minStock" value={product.minStock} onChange={handleChange} required min="0" />
            </div>
            <div className="form-group">
              <label htmlFor="expiryDate">تاریخ انقضا</label>
              <input type="date" id="expiryDate" name="expiryDate" value={product.expiryDate} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
             <div className="form-group">
                <label htmlFor="batchNumber">شماره بچ</label>
                <input type="text" id="batchNumber" name="batchNumber" value={product.batchNumber} onChange={handleChange} required />
             </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">توضیحات</label>
            <textarea id="description" name="description" value={product.description} onChange={handleChange} rows={3}></textarea>
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? 'در حال ذخیره...' : (isEditMode ? 'ذخیره تغییرات' : 'افزودن محصول')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProductForm;
