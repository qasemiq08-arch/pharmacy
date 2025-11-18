import api from './api';

export interface DashboardStats {
  totalProducts: number;
  totalSales: number;
  totalRevenue: number;
  lowStockProducts: number;
  todaySales: number;
  todayRevenue: number;
}

export interface RecentSale {
  id: string;
  customerName: string;
  totalAmount: number;
  date: string;
  items: number;
}

export interface StockAlert {
  id: string;
  name: string;
  currentStock: number;
  minStock: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recentSales: RecentSale[];
  stockAlerts: StockAlert[];
}

export const getDashboardData = async (): Promise<DashboardData> => {
  const token = localStorage.getItem('token');
  const response = await api.get('/dashboard', {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  // Backend returns { success, data: { totalSales, totalRevenue, lowStockProducts, recentSales } }
  const payload = response.data?.data || {};
  const lowStockArray = Array.isArray(payload.lowStockProducts) ? payload.lowStockProducts : [];
  const recentSalesArray = Array.isArray(payload.recentSales) ? payload.recentSales : [];

  const stats: DashboardStats = {
    totalProducts: typeof payload.totalProducts === 'number' ? payload.totalProducts : 0,
    totalSales: typeof payload.totalSales === 'number' ? payload.totalSales : 0,
    totalRevenue: typeof payload.totalRevenue === 'number' ? payload.totalRevenue : 0,
    lowStockProducts: lowStockArray.length,
    todaySales: typeof payload.todaySales === 'number' ? payload.todaySales : 0,
    todayRevenue: typeof payload.todayRevenue === 'number' ? payload.todayRevenue : 0,
  };

  const stockAlerts: StockAlert[] = lowStockArray.map((p: any) => ({
    id: String(p._id || p.id || ''),
    name: String(p.name || ''),
    currentStock: Number(p.stock || 0),
    minStock: Number(p.lowStock || 0),
  }));

  const recentSales: RecentSale[] = recentSalesArray.map((s: any) => ({
    id: String(s._id || s.id || ''),
    customerName: String(s.customerName || 'نامشخص'),
    totalAmount: Number(s.total || 0),
    date: s.createdAt ? new Date(s.createdAt).toLocaleDateString('fa-IR') : '',
    items: Array.isArray(s.products) ? s.products.length : Number(s.items || 0),
  }));

  return { stats, recentSales, stockAlerts };
};

export const getDashboardStats = async (): Promise<DashboardStats> => {
  const response = await api.get('/dashboard/stats');
  return response.data;
};

export const getRecentSales = async (): Promise<RecentSale[]> => {
  const response = await api.get('/dashboard/recent-sales');
  return response.data;
};

export const getStockAlerts = async (): Promise<StockAlert[]> => {
  const response = await api.get('/dashboard/stock-alerts');
  return response.data;
};
