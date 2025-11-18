import api from './api';

export interface Order {
  id: number;
  orderNumber: string;
  status: string;
  type: string;
  totalAmount: number;
  subtotal: number;
  taxAmount: number;
  shippingCost: number;
  paymentMethod: string;
  paymentStatus: string;
  prescriptionRequired: boolean;
  prescriptionVerified: boolean;
  createdAt: Date;
  CustomerId: number;
  Customer?: {
    id: number;
    name: string;
    phone: string;
    email: string;
  };
}

export interface CreateOrderRequest {
  cartId: number;
  paymentMethod: string;
  shippingMethod: string;
  shippingAddress: {
    recipientName: string;
    recipientPhone: string;
    address: string;
    postalCode: string;
    city: string;
    province: string;
  };
  customerNotes?: string;
}

const orderService = {
  createOrder: async (data: CreateOrderRequest): Promise<Order> => {
    const response = await api.post('/orders', data);
    return response.data;
  },

  getOrders: async (params?: any): Promise<{ orders: Order[]; total: number }> => {
    const response = await api.get('/orders', { params });
    return response.data;
  },

  getOrderById: async (orderId: number): Promise<Order> => {
    const response = await api.get(`/orders/${orderId}`);
    return response.data;
  },

  updateOrderStatus: async (orderId: number, status: string): Promise<Order> => {
    const response = await api.patch(`/orders/${orderId}/status`, { status });
    return response.data;
  },

  cancelOrder: async (orderId: number, reason?: string): Promise<Order> => {
    const response = await api.patch(`/orders/${orderId}/cancel`, { reason });
    return response.data;
  },

  getOrderStats: async (): Promise<any> => {
    const response = await api.get('/orders/stats');
    return response.data;
  },
};

export default orderService;