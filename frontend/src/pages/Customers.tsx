import React, { useEffect, useState } from 'react';
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from '../services/customerService';
import Button from '../components/common/Button';
import '../styles/Customers.css';

interface Customer {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  allergies?: string;
  notes?: string;
  createdAt: string;
}

const Customers: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    allergies: '',
    notes: '',
  });

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getCustomers(search, page);
      setCustomers(res.data || []);
      setPages(res.data?.pages || 1);
    } catch (err: any) {
      console.error('خطا در دریافت مشتریان:', err);
      setError(err?.response?.data?.error || 'خطا در دریافت مشتریان');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchCustomers();
    }, 300);
    return () => clearTimeout(timeout);
  }, [search, page]);

  // Reset page when search changes
  useEffect(() => {
    setPage(1);
  }, [search]);

  const resetForm = () => {
    setForm({ name: '', phone: '', email: '', address: '', allergies: '', notes: '' });
    setEditing(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateCustomer(editing._id, form);
      } else {
        await createCustomer(form);
      }
      resetForm();
      fetchCustomers();
    } catch (err) {
      console.error('خطا در ذخیره مشتری:', err);
    }
  };

  const handleEdit = (customer: Customer) => {
    setForm(customer);
    setEditing(customer);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('آیا از حذف مشتری اطمینان دارید؟')) {
      try {
        await deleteCustomer(id);
        fetchCustomers();
      } catch (err) {
        console.error('خطا در حذف مشتری:', err);
      }
    }
  };

  return (
    <div className="customers-container">
      <h2>مدیریت مشتریان</h2>
      <div className="customers-actions">
        <input
          type="text"
          placeholder="جستجو بر اساس نام، تلفن یا ایمیل..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <Button className="btn-primary" onClick={() => setShowForm(true)}>
          افزودن مشتری جدید
        </Button>
      </div>

      {loading && <div className="muted">در حال بارگذاری...</div>}
      {error && <div className="error">{error}</div>}

      {showForm && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>{editing ? 'ویرایش مشتری' : 'افزودن مشتری جدید'}</h3>
            <form onSubmit={handleSubmit}>
              <label>
                نام:
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </label>
              <label>
                تلفن:
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </label>
              <label>
                ایمیل:
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label>
                آدرس:
                <textarea
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </label>
              <label>
                آلرژی‌ها:
                <textarea
                  value={form.allergies}
                  onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                />
              </label>
              <label>
                یادداشت‌ها:
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button type="submit" className="btn btn-success">
                  ذخیره
                </button>
                <button type="button" className="btn btn-secondary" onClick={resetForm}>
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="data-table-container">
      <table className="data-table customers-table">
        <thead>
          <tr>
            <th>نام</th>
            <th>تلفن</th>
            <th>ایمیل</th>
            <th>آدرس</th>
            <th>آلرژی‌ها</th>
            <th>یادداشت‌ها</th>
            <th>تاریخ ثبت</th>
            <th>عملیات</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => (
            <tr key={c._id}>
              <td>{c.name}</td>
              <td>{c.phone}</td>
              <td>{c.email || '-'}</td>
              <td>{c.address || '-'}</td>
              <td>{c.allergies || '-'}</td>
              <td>{c.notes || '-'}</td>
              <td>{new Date(c.createdAt).toLocaleDateString('fa-IR')}</td>
              <td>
                <button className="btn btn-sm btn-warning" onClick={() => handleEdit(c)}>
                  ویرایش
                </button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(c._id)}>
                  حذف
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      {pages > 1 && (
        <div className="pagination-controls" style={{ marginTop: 12, display: 'flex', gap: 8 }}>
          <button
            className="btn"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            صفحه قبل
          </button>
          <div className="muted">صفحه {page} از {pages}</div>
          <button
            className="btn"
            disabled={page >= pages}
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
          >
            صفحه بعد
          </button>
        </div>
      )}
    </div>
  );
};

export default Customers;
