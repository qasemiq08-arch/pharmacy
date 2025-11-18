import React, { useContext, useEffect, useState } from 'react'
import api from '../services/api'
import { AuthContext } from '../context/AuthContext'

const Profile: React.FC = () => {
  const auth = useContext(AuthContext)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        setError('')
        const res = await api.get('/auth/me')
        const u = res.data?.data || {}
        setName(u.name || '')
        setEmail(u.email || '')
        setRole(u.role || '')
        setPhone(u.phone || '')
        setAddress(u.address || '')
        setAvatarUrl(u.avatarUrl || '')
      } catch (e: any) {
        setError(e?.response?.data?.error || 'خطا در دریافت پروفایل')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setLoading(true)
      setError('')
      setSuccess('')
      const payload: any = { name, email, phone, address, avatarUrl }
      if (newPassword) payload.newPassword = newPassword, payload.currentPassword = currentPassword
      const res = await api.put('/auth/me', payload)
      const updated = res.data?.data
      if (updated) {
        try {
          const stored = localStorage.getItem('user')
          const next = { ...(stored ? JSON.parse(stored) : {}), name: updated.name, email: updated.email, role: updated.role }
          localStorage.setItem('user', JSON.stringify(next))
        } catch {}
        setSuccess('پروفایل با موفقیت بروزرسانی شد')
        setCurrentPassword('')
        setNewPassword('')
      }
    } catch (e: any) {
      setError(e?.response?.data?.error || 'بروزرسانی ناموفق بود')
    } finally {
      setLoading(false)
    }
  }

  if (!auth?.user) {
    return <div className="container"><h2>برای مشاهده پروفایل، وارد شوید</h2></div>
  }

  return (
    <div className="container">
      <h2>پروفایل کاربر</h2>
      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}
      {avatarUrl && (
        <div style={{ margin: '8px 0' }}>
          <img src={avatarUrl} alt="avatar" style={{ maxWidth: 120, borderRadius: 8 }} />
        </div>
      )}
      <form onSubmit={submit} className="form">
        <div className="form-row">
          <label>نام</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>ایمیل</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="form-row">
          <label>نقش</label>
          <input value={role} readOnly />
        </div>
        <div className="form-row">
          <label>شماره تماس</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="form-row">
          <label>آدرس</label>
          <textarea value={address} onChange={(e) => setAddress(e.target.value)}></textarea>
        </div>
        <div className="form-row">
          <label>تصویر پروفایل (URL)</label>
          <input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://..." />
        </div>
        <hr />
        <div className="form-row">
          <label>رمز فعلی</label>
          <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="برای تغییر رمز، رمز فعلی را وارد کنید" />
        </div>
        <div className="form-row">
          <label>رمز جدید</label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="رمز جدید" />
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'در حال بروزرسانی...' : 'ثبت تغییرات'}</button>
        </div>
      </form>
    </div>
  )
}

export default Profile