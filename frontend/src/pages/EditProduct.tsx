import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ProductForm from '../components/products/ProductForm';
import { getProductById, updateProduct } from '../services/productService';

const EditProduct: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [initialData, setInitialData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  useEffect(() => {
    const fetchProduct = async () => {
      if (!id) return;
      try {
        const data = await getProductById(id);
        setInitialData(data);
      } catch (err: any) {
        setError(err.message || 'خطا در دریافت اطلاعات محصول');
      } finally {
        setPageLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  const handleSubmit = async (productData: any) => {
    if (!id) return;
    setError('');
    setLoading(true);
    try {
      await updateProduct(id, productData);
      navigate('/products');
    } catch (err: any) {
      setError(err.message || 'خطایی در ویرایش محصول رخ داد');
    } finally {
      setLoading(false);
    }
  };

  if (pageLoading) {
    return <div>در حال بارگذاری...</div>;
  }

  return (
    <ProductForm
      initialData={initialData}
      onSubmit={handleSubmit}
      loading={loading}
      error={error}
      isEditMode={true}
    />
  );
};

export default EditProduct;
