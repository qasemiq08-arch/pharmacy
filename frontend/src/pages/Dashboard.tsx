import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import * as dashboardService from '../services/dashboardService';
import type { DashboardStats, RecentSale, StockAlert } from '../services/dashboardService';

const Dashboard: React.FC = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    totalSales: 0,
    totalRevenue: 0,
    lowStockProducts: 0,
    todaySales: 0,
    todayRevenue: 0
  });
  
  const [recentSales, setRecentSales] = useState<RecentSale[]>([]);
  const [stockAlerts, setStockAlerts] = useState<StockAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError('');
        
        const dashboardData = await dashboardService.getDashboardData();
        setStats(dashboardData.stats);
        setRecentSales(dashboardData.recentSales);
        setStockAlerts(dashboardData.stockAlerts);
      } catch (error: any) {
        console.error('Error fetching dashboard data:', error);
        setError(error.response?.data?.error || 'خطا در دریافت اطلاعات داشبورد');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user, navigate]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fa-IR', {
      style: 'currency',
      currency: 'IRR'
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading">در حال بارگذاری...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container">
        <div className="error-message">{error}</div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>داشبورد داروخانه</h1>
        <p>خوش آمدید، {user?.name} - نمای کلی از عملکرد داروخانه</p>
      </div>

      {/* Statistics Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon products">
            <i className="fas fa-pills"></i>
          </div>
          <div className="stat-content">
            <h3>{stats.totalProducts}</h3>
            <p>کل محصولات</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon sales">
            <i className="fas fa-shopping-cart"></i>
          </div>
          <div className="stat-content">
            <h3>{stats.totalSales}</h3>
            <p>کل فروش‌ها</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon revenue">
            <i className="fas fa-money-bill-wave"></i>
          </div>
          <div className="stat-content">
            <h3>{formatCurrency(stats.totalRevenue)}</h3>
            <p>کل درآمد</p>
          </div>
        </div>

        <div className="stat-card alert">
          <div className="stat-icon low-stock">
            <i className="fas fa-exclamation-triangle"></i>
          </div>
          <div className="stat-content">
            <h3>{stats.lowStockProducts}</h3>
            <p>کمبود موجودی</p>
          </div>
        </div>

        <div className="stat-card today">
          <div className="stat-icon today-sales">
            <i className="fas fa-calendar-day"></i>
          </div>
          <div className="stat-content">
            <h3>{stats.todaySales}</h3>
            <p>فروش امروز</p>
          </div>
        </div>

        <div className="stat-card today">
          <div className="stat-icon today-revenue">
            <i className="fas fa-coins"></i>
          </div>
          <div className="stat-content">
            <h3>{formatCurrency(stats.todayRevenue)}</h3>
            <p>درآمد امروز</p>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        {/* Recent Sales */}
        <div className="content-section">
          <div className="section-header">
            <h2>فروش‌های اخیر</h2>
            <Link to="/sales" className="view-all-link">مشاهده همه</Link>
          </div>
          <div className="recent-sales">
            {recentSales.length > 0 ? (
              recentSales.map((sale) => (
                <div key={sale.id} className="sale-item">
                  <div className="sale-info">
                    <h4>{sale.customerName}</h4>
                    <p>{sale.items} قلم دارو</p>
                  </div>
                  <div className="sale-amount">
                    <span className="amount">{formatCurrency(sale.totalAmount)}</span>
                    <span className="date">{sale.date}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="no-data">
                <p>هیچ فروشی یافت نشد</p>
              </div>
            )}
          </div>
        </div>

        {/* Stock Alerts */}
        <div className="content-section">
          <div className="section-header">
            <h2>هشدارهای موجودی</h2>
            <Link to="/inventory" className="view-all-link">مدیریت موجودی</Link>
          </div>
          <div className="stock-alerts">
            {stockAlerts.length > 0 ? (
              stockAlerts.map((alert) => (
                <div key={alert.id} className="alert-item">
                  <div className="alert-info">
                    <h4>{alert.name}</h4>
                    <p>موجودی فعلی: {alert.currentStock}</p>
                  </div>
                  <div className="alert-status">
                    <span className="min-stock">حداقل: {alert.minStock}</span>
                    <span className="alert-badge">کمبود</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="no-data">
                <p>هیچ هشدار موجودی یافت نشد</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
