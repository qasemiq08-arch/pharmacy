import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', email: '', password: '', role: 'user' });
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user', password: '' });
  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = localStorage.getItem('token');
        const role = auth?.user?.role;
        if (!token || role !== 'admin') {
          navigate('/login');
          return;
        }
        setLoading(true);
        setError('');
        const res = await api.get('/users', { params: { q, page, limit } });
        const payload = res.data || {};
        const data = payload.data || [];
        setUsers(Array.isArray(data) ? data : []);
        setTotal(Number(payload.total || 0));
      } catch (err: any) {
        setError(err?.response?.data?.error || 'خطا در دریافت کاربران');
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [q, page, limit]);

  const handleRoleChange = async (id: string, role: string) => {
    try {
      await api.put(`/users/${id}`, { role });
      setUsers(users.map(user => user._id === id ? { ...user, role } : user));
    } catch (err) {
      console.error(err);
    }
  };

  const openCreate = () => {
    setCreateForm({ name: '', email: '', password: '', role: 'user' });
    setShowCreate(true);
  };

  const submitCreate = async () => {
    try {
      setLoading(true);
      const res = await api.post('/users', createForm);
      const created = res.data?.data;
      if (created) {
        setUsers([created, ...users]);
        setShowCreate(false);
      }
    } catch (err) {
      setError('ایجاد کاربر ناموفق بود');
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (u: User) => {
    setEditUserId(u._id);
    setEditForm({ name: u.name, email: u.email, role: u.role, password: '' });
  };

  const submitEdit = async () => {
    if (!editUserId) return;
    try {
      setLoading(true);
      const payload: any = { name: editForm.name, email: editForm.email, role: editForm.role };
      if (editForm.password && editForm.password.trim()) payload.password = editForm.password;
      const res = await api.put(`/users/${editUserId}`, payload);
      const updated = res.data?.data;
      if (updated) {
        setUsers(users.map(u => u._id === editUserId ? { ...u, ...updated } : u));
        setEditUserId(null);
      }
    } catch (err) {
      setError('ویرایش کاربر ناموفق بود');
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (id: string) => {
    try {
      setLoading(true);
      await api.delete(`/users/${id}`);
      setUsers(users.filter(u => u._id !== id));
      setTotal(Math.max(total - 1, 0));
    } catch (err) {
      setError('حذف کاربر ناموفق بود');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="user-management-container">
      <div className="user-management-header">
        <h2>مدیریت کاربران</h2>
        <div className="actions">
          <button className="btn btn-primary" onClick={openCreate}>کاربر جدید</button>
        </div>
      </div>
      <div className="filters">
        <input type="text" placeholder="جستجو نام یا ایمیل" value={q} onChange={(e) => { setPage(1); setQ(e.target.value); }} className="filter-input" />
        <select value={limit} onChange={(e) => { setPage(1); setLimit(Number(e.target.value)); }} className="filter-select">
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={50}>50</option>
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading && <div className="loading">در حال بارگذاری...</div>}
      <table className="user-table">
        <thead>
          <tr>
            <th>نام</th>
            <th>ایمیل</th>
            <th>نقش</th>
            <th>اقدامات</th>
          </tr>
        </thead>
        <tbody>
          {users.map(user => (
            <tr key={user._id}>
              <td>{user._id === editUserId ? (<input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />) : user.name}</td>
              <td>{user._id === editUserId ? (<input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />) : user.email}</td>
              <td>
                {user._id === editUserId ? (
                  <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}>
                    <option value="admin">مدیر</option>
                    <option value="user">کاربر</option>
                  </select>
                ) : (
                  <select value={user.role} onChange={e => handleRoleChange(user._id, e.target.value)}>
                    <option value="admin">مدیر</option>
                    <option value="user">کاربر</option>
                  </select>
                )}
              </td>
              <td>
                {user._id === editUserId ? (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input type="password" placeholder="رمز جدید" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} />
                    <button className="btn btn-primary" onClick={submitEdit}>ثبت</button>
                    <button className="btn" onClick={() => setEditUserId(null)}>انصراف</button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn" onClick={() => startEdit(user)}>ویرایش</button>
                    <button className="btn btn-danger" onClick={() => deleteUser(user._id)}>حذف</button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pagination">
        <span>مجموع: {total}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>قبلی</button>
          <span>صفحه {page}</span>
          <button className="btn" disabled={(page * limit) >= total} onClick={() => setPage(page + 1)}>بعدی</button>
        </div>
      </div>
      {showCreate && (
        <div className="modal">
          <div className="modal-content">
            <h3>کاربر جدید</h3>
            <input placeholder="نام" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
            <input placeholder="ایمیل" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
            <input placeholder="رمز عبور" type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
            <select value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}>
              <option value="admin">مدیر</option>
              <option value="user">کاربر</option>
            </select>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn btn-primary" onClick={submitCreate}>ایجاد</button>
              <button className="btn" onClick={() => setShowCreate(false)}>بستن</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
