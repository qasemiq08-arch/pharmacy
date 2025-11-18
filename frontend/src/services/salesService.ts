import api from './api';

interface SaleItem {
  product: string;
  quantity: number;
  unitPrice: number;
}

interface Payment {
  cash: number;
  card: number;
  credit: number;
}

interface Sale {
  _id: string;
  products: SaleItem[];
  total: number;
  customer?: {
    _id: string;
    name: string;
    phone?: string;
  } | null;
  payments: Payment;
  insuranceProvider?: string;
  insuranceShare?: number;
  patientShare?: number;
  prescriptionId?: string;
  createdAt: string;
  updatedAt: string;
}

interface CreateSaleData {
  products: { product: string; quantity: number }[];
  total: number;
  customer?: string;
  payments: Payment;
  insuranceProvider?: string;
  insuranceShare?: number;
  patientShare?: number;
  prescriptionId?: string;
}

interface SalesResponse {
  success: boolean;
  data: Sale[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

interface SaleResponse {
  success: boolean;
  data: Sale;
}

// Authorization header is attached via shared api interceptor

export const salesService = {
  // Get all sales with pagination and filters
  async getSales(params?: {
    page?: number;
    limit?: number;
    search?: string;
    fromDate?: string;
    toDate?: string;
    minTotal?: number;
    maxTotal?: number;
    customerId?: string;
  }): Promise<SalesResponse> {
    const response = await api.get('/sales', { params });
    return response.data;
  },

  // Get a single sale by ID
  async getSaleById(id: string): Promise<SaleResponse> {
    const response = await api.get(`/sales/${id}`);
    return response.data;
  },

  // Create a new sale
  async createSale(saleData: CreateSaleData): Promise<SaleResponse> {
    const response = await api.post('/sales', saleData);
    return response.data;
  },

  // Get sales by customer
  async getSalesByCustomer(customerId: string, params?: {
    page?: number;
    limit?: number;
    fromDate?: string;
    toDate?: string;
  }): Promise<SalesResponse> {
    const response = await api.get(`/sales/customer/${customerId}`, { params });
    return response.data;
  },

  // Get daily sales summary
  async getDailySales(date?: string): Promise<{ success: boolean; data: { totalSales: number; totalAmount: number; averageOrderValue: number } }> {
    const response = await api.get('/sales/daily-summary', { params: date ? { date } : {} });
    return response.data;
  },

  // Get sales statistics
  async getSalesStats(period?: 'week' | 'month' | 'year'): Promise<{ success: boolean; data: any }> {
    const response = await api.get('/sales/stats', { params: period ? { period } : {} });
    return response.data;
  },
};

export type { Sale, SaleItem, Payment, CreateSaleData, SalesResponse, SaleResponse };
