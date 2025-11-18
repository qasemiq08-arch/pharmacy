import api from './api';

export interface Payment {
  id: number;
  amount: number;
  currency: string;
  method: string;
  status: string;
  gateway: string;
  transactionId?: string;
  referenceId?: string;
  trackingCode?: string;
  errorMessage?: string;
  paidAt?: Date;
  refundedAt?: Date;
  refundAmount?: number;
  refundReason?: string;
  OrderId: number;
}

export interface CreatePaymentRequest {
  orderId: number;
  amount: number;
  method: string;
  gateway: string;
}

export interface ProcessPaymentRequest {
  paymentId: number;
  trackingCode: string;
}

export interface RefundRequest {
  paymentId: number;
  amount: number;
  reason: string;
}

const paymentService = {
  createPayment: async (data: CreatePaymentRequest): Promise<Payment> => {
    const response = await api.post('/payments', data);
    return response.data;
  },

  processPayment: async (data: ProcessPaymentRequest): Promise<Payment> {
    const response = await api.post('/payments/process', data);
    return response.data;
  },

  getPaymentById: async (paymentId: number): Promise<Payment> => {
    const response = await api.get(`/payments/${paymentId}`);
    return response.data;
  },

  getOrderPayments: async (orderId: number): Promise<Payment[]> => {
    const response = await api.get(`/payments/order/${orderId}`);
    return response.data;
  },

  refundPayment: async (data: RefundRequest): Promise<Payment> => {
    const response = await api.post('/payments/refund', data);
    return response.data;
  },

  getPaymentStats: async (): Promise<any> => {
    const response = await api.get('/payments/stats');
    return response.data;
  },
};

export default paymentService;