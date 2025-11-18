import React, { useState, useEffect } from 'react';
import { salesService } from '../services/salesService';
import '../styles/SalesReports.css';

interface SalesReport {
  period: string;
  totalSales: number;
  totalAmount: number;
  averageOrderValue: number;
  topProducts: Array<{
    product: string;
    name: string;
    quantity: number;
    revenue: number;
  }>;
  salesByPaymentMethod: {
    cash: number;
    card: number;
    credit: number;
  };
}

const SalesReports: React.FC = () => {
  const [reportType, setReportType] = useState<'daily' | 'weekly' | 'monthly' | 'custom'>('daily');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [salesData, setSalesData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const today = new Date();
    const formattedDate = today.toISOString().split('T')[0];
    setStartDate(formattedDate);
    setEndDate(formattedDate);
  }, []);

  const fetchSalesReport = async () => {
    setLoading(true);
    setError('');
    
    try {
      let params: any = {};
      
      if (reportType === 'custom' && startDate && endDate) {
        params.fromDate = startDate;
        params.toDate = endDate;
      } else if (reportType === 'daily') {
        params.fromDate = new Date().toISOString().split('T')[0];
      } else if (reportType === 'weekly') {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        params.fromDate = weekAgo.toISOString().split('T')[0];
      } else if (reportType === 'monthly') {
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        params.fromDate = monthAgo.toISOString().split('T')[0];
      }

      const response = await salesService.getSales(params);
      setSalesData(response.data);
      
      // Calculate additional metrics
      if (response.data && response.data.length > 0) {
        const totalRevenue = response.data.reduce((sum: number, sale: any) => sum + sale.total, 0);
        const totalOrders = response.data.length;
        const averageOrderValue = totalRevenue / totalOrders;
        
        // Group by payment method
        const paymentMethods = response.data.reduce((acc: any, sale: any) => {
          acc.cash += sale.payments.cash;
          acc.card += sale.payments.card;
          acc.credit += sale.payments.credit;
          return acc;
        }, { cash: 0, card: 0, credit: 0 });

        setSalesData({
          sales: response.data,
          totalRevenue,
          totalOrders,
          averageOrderValue,
          paymentMethods,
          pagination: response.pagination
        });
      }
    } catch (err: any) {
      console.error('Error fetching sales report:', err);
      setError('خطا در دریافت گزارش فروش');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fa-IR');
  };

  return (
    <div className="sales-reports-container">
      <h2>گزارشات فروش</h2>
      
      <div className="reports-filters">
        <div className="filter-group">
          <label>نوع گزارش:</label>
          <select value={reportType} onChange={(e) => setReportType(e.target.value as any)}>
            <option value="daily">روزانه</option>
            <option value="weekly">هفتگی</option>
            <option value="monthly">ماهانه</option>
            <option value="custom">سفارشی</option>
          </select>
        </div>
        
        {reportType === 'custom' && (
          <div className="date-filters">
            <div className="filter-group">
              <label>از تاریخ:</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label>تا تاریخ:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        )}
        
        <button className="btn btn-primary" onClick={fetchSalesReport} disabled={loading}>
          {loading ? 'در حال بارگذاری...' : 'دریافت گزارش'}
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      {salesData && (
        <div className="reports-content">
          <div className="summary-cards">
            <div className="summary-card">
              <h3>کل فروش</h3>
              <p className="value">{formatCurrency(salesData.totalRevenue)}</p>
            </div>
            <div className="summary-card">
              <h3>تعداد سفارشات</h3>
              <p className="value">{salesData.totalOrders.toLocaleString('fa-IR')}</p>
            </div>
            <div className="summary-card">
              <h3>میانگین سفارش</h3>
              <p className="value">{formatCurrency(salesData.averageOrderValue)}</p>
            </div>
          </div>

          <div className="payment-methods">
            <h3>تقسیم‌بندی پرداخت‌ها</h3>
            <div className="payment-chart">
              <div className="payment-item">
                <span className="label">نقدی:</span>
                <span className="value">{formatCurrency(salesData.paymentMethods.cash)}</span>
                <div className="bar">
                  <div 
                    className="bar-fill cash"
                    style={{ width: `${(salesData.paymentMethods.cash / salesData.totalRevenue) * 100}%` }}
                  ></div>
                </div>
              </div>
              <div className="payment-item">
                <span className="label">کارتخوان:</span>
                <span className="value">{formatCurrency(salesData.paymentMethods.card)}</span>
                <div className="bar">
                  <div 
                    className="bar-fill card"
                    style={{ width: `${(salesData.paymentMethods.card / salesData.totalRevenue) * 100}%` }}
                  ></div>
                </div>
              </div>
              <div className="payment-item">
                <span className="label">اعتباری:</span>
                <span className="value">{formatCurrency(salesData.paymentMethods.credit)}</span>
                <div className="bar">
                  <div 
                    className="bar-fill credit"
                    style={{ width: `${(salesData.paymentMethods.credit / salesData.totalRevenue) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>

          <div className="recent-sales">
            <h3>آخرین فروش‌ها</h3>
            <div className="data-table-container sales-table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>تاریخ</th>
                    <th>مشتری</th>
                    <th>مبلغ کل</th>
                    <th>روش پرداخت</th>
                    <th>شناسه نسخه</th>
                  </tr>
                </thead>
                <tbody>
                  {salesData.sales.slice(0, 10).map((sale: any) => (
                    <tr key={sale._id}>
                      <td>{formatDate(sale.createdAt)}</td>
                      <td>{sale.customer ? sale.customer.name : 'بدون مشتری'}</td>
                      <td>{formatCurrency(sale.total)}</td>
                      <td>
                        {sale.payments.cash > 0 && 'نقدی '}
                        {sale.payments.card > 0 && 'کارت '}
                        {sale.payments.credit > 0 && 'اعتباری'}
                      </td>
                      <td>{sale.prescriptionId || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesReports;
