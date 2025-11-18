import api from './api';

export interface CartItem {
  id?: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  prescriptionRequired?: boolean;
  prescriptionImage?: string;
  notes?: string;
  reservedQuantity?: number;
  Product?: {
    id: number;
    name: string;
    englishName: string;
    brandName: string;
    genericName: string;
    ircCode: string;
    dosage: string;
    sellingPrice: number;
    onlinePrice?: number;
    stock: number;
    availableStock?: number;
    imageUrl?: string;
    isDrug: boolean;
    requiresPrescription?: boolean;
    maxOrderQuantity?: number;
  };
}

export interface ShoppingCart {
  id?: number;
  sessionId?: string;
  status: 'active' | 'expired' | 'converted';
  expiresAt?: Date;
  totalAmount: number;
  itemCount: number;
  CartItems?: CartItem[];
  CustomerId?: number;
}

export interface AddToCartRequest {
  productId: number;
  quantity: number;
  prescriptionImage?: string;
  notes?: string;
}

export interface UpdateCartItemRequest {
  quantity: number;
  prescriptionImage?: string;
  notes?: string;
}

const cartService = {
  // Get active cart
  getActiveCart: async (): Promise<ShoppingCart> => {
    const response = await api.get('/shopping-cart');
    return response.data;
  },

  // Create new cart
  createCart: async (): Promise<ShoppingCart> => {
    const response = await api.post('/shopping-cart');
    return response.data;
  },

  // Add item to cart
  addToCart: async (data: AddToCartRequest): Promise<CartItem> => {
    const response = await api.post('/shopping-cart/items', data);
    return response.data;
  },

  // Update cart item
  updateCartItem: async (itemId: number, data: UpdateCartItemRequest): Promise<CartItem> => {
    const response = await api.put(`/shopping-cart/items/${itemId}`, data);
    return response.data;
  },

  // Remove item from cart
  removeFromCart: async (itemId: number): Promise<void> => {
    await api.delete(`/shopping-cart/items/${itemId}`);
  },

  // Clear cart
  clearCart: async (): Promise<void> => {
    await api.delete('/shopping-cart/clear');
  },

  // Get cart by ID
  getCartById: async (cartId: number): Promise<ShoppingCart> => {
    const response = await api.get(`/shopping-cart/${cartId}`);
    return response.data;
  },
};

export default cartService;
