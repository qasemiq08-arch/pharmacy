import api from './api';

export interface Product {
  _id?: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  lowStock: number;
  category: string;
  supplier: string;
  barcode?: string;
  expiryDate?: string;
  batchNumber?: string;
  requiresPrescription?: boolean;
  severeSideEffectWarning?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const getProducts = async (): Promise<Product[]> => {
  const response = await api.get('/products');
  const payload = response.data;
  // Backend commonly wraps lists in { success, data }
  return Array.isArray(payload) ? payload : payload?.data || [];
};

export const getProductById = async (id: string): Promise<Product> => {
  const response = await api.get(`/products/${id}`);
  const payload = response.data;
  return payload?.data || payload;
};

export const createProduct = async (productData: Omit<Product, '_id'>): Promise<Product> => {
  const response = await api.post('/products', productData);
  const payload = response.data;
  return payload?.data || payload;
};

export const updateProduct = async (id: string, productData: Partial<Product>): Promise<Product> => {
  const response = await api.put(`/products/${id}`, productData);
  const payload = response.data;
  return payload?.data || payload;
};

export const deleteProduct = async (id: string): Promise<void> => {
  await api.delete(`/products/${id}`);
};

export const searchProducts = async (query: string): Promise<Product[]> => {
  const response = await api.get(`/products/search?q=${encodeURIComponent(query)}`);
  const payload = response.data;
  return Array.isArray(payload) ? payload : payload?.data || [];
};

export const getLowStockProducts = async (): Promise<Product[]> => {
  const response = await api.get('/products/low-stock');
  const payload = response.data;
  return Array.isArray(payload) ? payload : payload?.data || [];
};

export const getProductsByCategory = async (category: string): Promise<Product[]> => {
  const response = await api.get(`/products/category/${encodeURIComponent(category)}`);
  const payload = response.data;
  return Array.isArray(payload) ? payload : payload?.data || [];
};

// Aggregate service object for consumers expecting a namespaced API
export const productService = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  searchProducts,
  getLowStockProducts,
  getProductsByCategory,
};
