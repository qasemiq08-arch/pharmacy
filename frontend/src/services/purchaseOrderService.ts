import api from './api';

export interface PurchaseOrderItemDTO {
  product: string;
  quantity: number;
  unitPrice?: number;
}

export interface PurchaseOrderDTO {
  _id: string;
  supplier: string;
  status: 'draft' | 'ordered' | 'confirmed' | 'shipped' | 'partially_received' | 'received' | 'canceled';
  items: { product: { _id: string; name: string; supplier?: string; category?: string }; quantity: number; unitPrice?: number; receivedQuantity?: number }[];
  notes?: string;
  createdAt: string;
  receivedAt?: string;
  totalCost?: number;
  statusHistory?: { status: PurchaseOrderDTO['status']; changedAt?: string; changedBy?: string }[];
}

export const purchaseOrderService = {
  async getOrders(params?: { supplier?: string; status?: string; page?: number; limit?: number }): Promise<{ success: boolean; data: PurchaseOrderDTO[]; total: number; page: number; pages: number }> {
    const res = await api.get('/purchase-orders', { params });
    return res.data;
  },

  async createOrder(payload: { supplier: string; items: PurchaseOrderItemDTO[]; notes?: string; status?: 'ordered' | 'draft' }): Promise<{ success: boolean; data: PurchaseOrderDTO }> {
    const res = await api.post('/purchase-orders', payload);
    return res.data;
  },

  async receiveOrder(id: string): Promise<{ success: boolean; data: PurchaseOrderDTO }> {
    const res = await api.put(`/purchase-orders/${id}/receive`);
    return res.data;
  },

  async cancelOrder(id: string): Promise<{ success: boolean; data: PurchaseOrderDTO }> {
    const res = await api.put(`/purchase-orders/${id}/cancel`);
    return res.data;
  },

  async updateStatus(id: string, status: PurchaseOrderDTO['status']): Promise<{ success: boolean; data: PurchaseOrderDTO }> {
    const res = await api.put(`/purchase-orders/${id}/status`, { status });
    return res.data;
  },

  async receiveItems(id: string, items: { product: string; quantity: number }[]): Promise<{ success: boolean; data: PurchaseOrderDTO }> {
    const res = await api.put(`/purchase-orders/${id}/receive-items`, { items });
    return res.data;
  },
};

export type { PurchaseOrderDTO };
