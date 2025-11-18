import React, { useEffect, useMemo, useState } from 'react';
import api from '../services/api';

interface Category {
  id: number;
  name: string;
  nameFa: string;
  description?: string;
  parentId: number | null;
  level?: number;
  path?: string;
  slug?: string;
  metaTitle?: string;
  metaDescription?: string;
  isActive?: boolean;
  sortOrder?: number;
  imageUrl?: string;
  children?: Category[];
}

const emptyForm: Omit<Category, 'id' | 'children'> = {
  name: '',
  nameFa: '',
  description: '',
  parentId: null,
  level: 0,
  path: '',
  slug: '',
  metaTitle: '',
  metaDescription: '',
  isActive: true,
  sortOrder: 0,
  imageUrl: '',
};

const CategoryManagement: React.FC = () => {
  const [tree, setTree] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [form, setForm] = useState<Omit<Category, 'id' | 'children'>>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedParent, setSelectedParent] = useState<Category | null>(null);

  const loadTree = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/categories/tree');
      const payload = res.data?.data || res.data;
      setTree(Array.isArray(payload) ? payload : []);
    } catch (e: any) {
      console.error('Error loading categories:', e);
      setError(e?.response?.data?.message || 'خطا در دریافت دسته‌بندی‌ها');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTree();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setSelectedParent(null);
  };

  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  };

  const startCreate = (parent?: Category) => {
    setSelectedParent(parent || null);
    setEditingId(null);
    setForm({
      ...emptyForm,
      parentId: parent ? parent.id : null,
      level: parent ? (parent.level || 0) + 1 : 0,
    });
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setSelectedParent(null);
    setForm({
      name: cat.name || '',
      nameFa: cat.nameFa || '',
      description: cat.description || '',
      parentId: cat.parentId || null,
      level: cat.level || 0,
      path: cat.path || '',
      slug: cat.slug || '',
      metaTitle: cat.metaTitle || '',
      metaDescription: cat.metaDescription || '',
      isActive: cat.isActive !== false,
      sortOrder: cat.sortOrder || 0,
      imageUrl: cat.imageUrl || '',
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (!payload.slug && payload.name) {
        payload.slug = generateSlug(payload.name);
      }
      if (editingId) {
        await api.put(`/categories/${editingId}`, payload);
      } else {
        // build hierarchical path on backend; just send slug and parentId
        await api.post('/categories', payload);
      }
      await loadTree();
      resetForm();
    } catch (e: any) {
      console.error('Error saving category:', e);
      alert(e?.response?.data?.message || 'خطا در ذخیره دسته‌بندی');
    }
  };

  const remove = async (cat: Category) => {
    if (!window.confirm(`حذف دسته‌بندی "${cat.nameFa || cat.name}"؟`)) return;
    try {
      await api.delete(`/categories/${cat.id}`);
      await loadTree();
    } catch (e: any) {
      alert(e?.response?.data?.message || 'خطا در حذف دسته‌بندی');
    }
  };

  const renderNode = (cat: Category) => {
    return (
      <li key={cat.id}>
        <div className="row" style={{ alignItems: 'center', gap: 8 }}>
          <strong>{cat.nameFa || cat.name}</strong>
          {cat.isActive === false && <span style={{ color: '#777' }}> (غیرفعال)</span>}
          <span style={{ color: '#999', marginInlineStart: 8 }}>{cat.slug}</span>
        </div>
        <div style={{ display: 'flex', gap: 8, margin: '6px 0 12px 0' }}>
          <button className="btn" onClick={() => startCreate(cat)}>زیردسته</button>
          <button className="btn" onClick={() => startEdit(cat)}>ویرایش</button>
          <button className="btn btn-danger" onClick={() => remove(cat)}>حذف</button>
        </div>
        {cat.children && cat.children.length > 0 && (
          <ul style={{ paddingInlineStart: 16 }}>
            {cat.children.map(renderNode)}
          </ul>
        )}
      </li>
    );
  };

  const flatCount = useMemo(() => {
    const walk = (nodes: Category[]): number => nodes.reduce((acc, n) => acc + 1 + walk(n.children || []), 0);
    return walk(tree);
  }, [tree]);

  return (
    <div className="products-container">
      <div className="products-header">
        <h1>مدیریت دسته‌بندی‌ها</h1>
      </div>

      {error && <div className="error" style={{ color: 'red', marginBottom: 12 }}>{error}</div>}

      <div style={{ marginBottom: 12, display: 'flex', gap: 8 }}>
        <button className="btn btn-primary" onClick={() => startCreate()}>افزودن دسته‌بندی جدید</button>
        <span style={{ color: '#666' }}>تعداد کل: {flatCount}</span>
      </div>

      {loading ? (
        <div className="loading">در حال بارگذاری...</div>
      ) : tree.length === 0 ? (
        <div style={{ color: '#777' }}>هیچ دسته‌بندی‌ای یافت نشد</div>
      ) : (
        <ul style={{ listStyle: 'none', paddingInlineStart: 0 }}>
          {tree.map(renderNode)}
        </ul>
      )}

      <hr style={{ margin: '16px 0' }} />
      <h2 style={{ marginBottom: 8 }}>{editingId ? 'ویرایش دسته‌بندی' : selectedParent ? 'افزودن زیردسته' : 'افزودن دسته‌بندی جدید'}</h2>

      <form onSubmit={submit} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <input type="text" required placeholder="نام انگلیسی" value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value, slug: generateSlug(e.target.value), metaTitle: e.target.value }))} />
        <input type="text" required placeholder="نام فارسی" value={form.nameFa} onChange={(e) => setForm((f) => ({ ...f, nameFa: e.target.value }))} />
        <input type="text" placeholder="Slug" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
        <input type="text" placeholder="عنوان متا" value={form.metaTitle} onChange={(e) => setForm((f) => ({ ...f, metaTitle: e.target.value }))} />
        <input type="text" placeholder="توضیحات متا" value={form.metaDescription} onChange={(e) => setForm((f) => ({ ...f, metaDescription: e.target.value }))} />
        <input type="text" placeholder="URL تصویر" value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))} />
        <textarea placeholder="توضیحات" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} style={{ gridColumn: '1 / span 3' }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={!!form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} /> فعال
        </label>
        <input type="number" placeholder="ترتیب" value={form.sortOrder || 0} onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))} />
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-primary" type="submit">{editingId ? 'به‌روزرسانی' : 'ایجاد'}</button>
          <button className="btn" type="button" onClick={resetForm}>انصراف</button>
        </div>
      </form>
    </div>
  );
};

export default CategoryManagement;

