import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ProductForm from '../components/products/ProductForm';
import { createProduct } from '../services/productService';

const AddProduct: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (productData: any) => {
    setError('');
    setLoading(true);
    try {
      await createProduct(productData);
      navigate('/products');
    } catch (err: any) {
      setError(err.message || 'خطایی در افزودن محصول رخ داد');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProductForm 
      onSubmit={handleSubmit} 
      loading={loading} 
      error={error} 
    />
  );
};

export default AddProduct;
