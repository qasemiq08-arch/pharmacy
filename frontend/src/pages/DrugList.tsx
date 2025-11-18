import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../services/api';
const DEFAULT_IMAGE = '/default-drug-image.png';

interface Drug {
  _id: string;
  name: string;
  englishName?: string;
  brandName?: string;
  genericName?: string;
  genericCode?: string;
  ircCode?: string;
  dosage?: string;
  form?: string;
  manufacturer?: string;
  description?: string;
  sellingPrice?: number;
  imageUrl?: string;
}

const DrugList = () => {
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const location = useLocation();

  // Initialize search from URL query (e.g., /drugs?q=aspirin)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get('q') || '';
    // Only update when different to avoid cursor jump
    if (q !== searchQuery) setSearchQuery(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  const fetchDrugs = async (pageNum = 1, query = '') => {
    setLoading(true);
    try {
      const response = await api.get(`/products`, { params: { page: pageNum, q: query } });
      const payload = response?.data ?? {};
      const items = Array.isArray(payload.data) ? payload.data : [];
      const currentPage = Number(payload.page) || pageNum;
      const total = Number(payload.total) || 0;
      const limit = Number(payload.limit) || 20;

      setDrugs(prev => pageNum === 1 ? items : [...prev, ...items]);
      setHasMore(currentPage < Math.ceil(total / limit));
      setPage(currentPage);
    } catch (err) {
      setError('خطا در دریافت اطلاعات داروها.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Group by genericCode or genericName
  const grouped = useMemo(() => {
    const groups: Record<string, Drug[]> = {};
    for (const d of drugs) {
      const key = d.genericCode || d.genericName || 'بدون کد ژنریک';
      if (!groups[key]) groups[key] = [];
      groups[key].push(d);
    }
    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0], 'fa'));
  }, [drugs]);

  const renderFormDosage = (drug: Drug) => {
    const formFaMap: Record<string, string> = {
      Tablet: 'قرص',
      Capsule: 'کپسول',
      Ampoule: 'آمپول',
      Syrup: 'شربت',
      Ointment: 'پماد',
      Cream: 'کرم',
      Gel: 'ژل',
    };
    const formLabel = drug.form ? (formFaMap[drug.form] || drug.form) : '';
    const doseLabel = drug.dosage || '';
    return [formLabel, doseLabel].filter(Boolean).join(' / ');
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchDrugs(1, searchQuery);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      setLoadingMore(true);
      fetchDrugs(page + 1, searchQuery).finally(() => setLoadingMore(false));
    }
  };

  const onImageError = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
    // Prevent error loop, then set fallback
    event.currentTarget.onerror = null;
    event.currentTarget.src = DEFAULT_IMAGE;
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">لیست داروها</h1>
      <div className="mb-4">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="جستجوی دارو..."
          className="w-full p-2 border rounded"
        />
      </div>
      {loading && page === 1 ? (
        <div className="text-center">
          <p>در حال بارگذاری...</p>
        </div>
      ) : error ? (
        <div className="text-center text-red-500">
          <p>{error}</p>
        </div>
      ) : (
        <>
          {(grouped || []).map(([key, items]) => (
            <div key={key} className="mb-8">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">
                  ژنریک: {items[0]?.genericName || key}
                  <span className="text-sm text-gray-500 ml-2">({items[0]?.genericCode || key})</span>
                </h2>
                <span className="text-sm text-gray-600">تعداد برند: {items.length}</span>
              </div>
              <div className="overflow-x-auto mt-3">
                <table className="min-w-full border border-gray-200">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="p-2 border">برند</th>
                      <th className="p-2 border">فرم/دوز</th>
                      <th className="p-2 border">تولیدکننده</th>
                      <th className="p-2 border">نام و مشخصات فارسی</th>
                      <th className="p-2 border">جزئیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((drug) => (
                      <tr key={drug._id}>
                        <td className="p-2 border">{drug.brandName || drug.name}</td>
                        <td className="p-2 border">{renderFormDosage(drug)}</td>
                        <td className="p-2 border">{drug.manufacturer || '-'}</td>
                        <td className="p-2 border">
                          <div className="text-sm">
                            <div><strong>نام ژنریک:</strong> {drug.genericName || '-'}</div>
                            <div><strong>نام:</strong> {drug.name}</div>
                            {drug.description && (<div className="text-gray-600">{drug.description}</div>)}
                          </div>
                        </td>
                        <td className="p-2 border text-center">
                          <Link to={`/drugs/${drug._id}`} className="text-blue-600 hover:underline">مشاهده</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          {!loading && (drugs || []).length === 0 && (
            <div className="text-center text-gray-500 mt-6">هیچ دارویی یافت نشد.</div>
          )}
          {hasMore && (
            <div className="flex justify-center mt-8">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="bg-gray-200 px-4 py-2 rounded disabled:opacity-50"
              >
                {loadingMore ? 'در حال بارگذاری...' : 'بیشتر'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DrugList;

