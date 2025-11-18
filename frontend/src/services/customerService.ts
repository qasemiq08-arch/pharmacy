import api from './api';

export const getCustomers = async (search: string, page: number) => {
  const response = await api.get('/customers', {
    params: { search: search || undefined, page, limit: 20 },
  });
  return response.data;
};

export const createCustomer = async (customerData: any) => {
  const response = await api.post('/customers', customerData);
  return response.data;
};

export const updateCustomer = async (id: string, customerData: any) => {
  const response = await api.put(`/customers/${id}`, customerData);
  return response.data;
};

export const deleteCustomer = async (id: string) => {
  const response = await api.delete(`/customers/${id}`);
  return response.data;
};
