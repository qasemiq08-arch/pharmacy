import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
const DEFAULT_IMAGE = '/default-drug-image.png';

interface DrugDetails {
  _id: string;
  name: string;
  englishName: string;
  imageUrl: string;
  generalCategory: string;
  summary: string;
  pharmacokinetics: string;
  indications: string[];
  contraindications: string[];
  warnings: string[];
  sideEffects: string[];
  dosage: string;
}

const DrugDetail = () => {
  const { id } = useParams<{ id: string }>();
  const [drug, setDrug] = useState<DrugDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDrugDetails = async () => {
      try {
        const { data } = await axios.get(`/api/v1/products/${id}`);
        setDrug(data.data);
      } catch (err) {
        setError('خطا در دریافت جزئیات دارو.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchDrugDetails();
  }, [id]);

  const onImageError = (event: React.SyntheticEvent<HTMLImageElement, Event>) => {
    // Prevent error loop, then set fallback
    event.currentTarget.onerror = null;
    event.currentTarget.src = DEFAULT_IMAGE;
  };

  if (loading) {
    return <div className="text-center p-4">در حال بارگذاری...</div>;
  }

  if (error) {
    return <div className="text-center text-red-500 p-4">{error}</div>;
  }

  if (!drug) {
    return <div className="text-center p-4">دارو یافت نشد.</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex flex-col md:flex-row gap-8">
        <div className="md:w-1/3 flex flex-col items-center">
          {drug.imageUrl ? (
            <img src={drug.imageUrl} onError={onImageError} alt={drug.name} className="w-64 h-64 object-cover rounded-lg shadow-lg" />
          ) : (
            <img src={DEFAULT_IMAGE} alt={drug.name} className="w-64 h-64 object-cover rounded-lg shadow-lg" />
          )}
          <h1 className="text-3xl font-bold mt-4 text-center">{drug.name}</h1>
          <p className="text-lg text-gray-600 text-center">{drug.englishName}</p>
          <p className="text-md text-gray-500 mt-2">{drug.generalCategory}</p>
        </div>
        <div className="md:w-2/3">
          <div className="prose max-w-none">
            <h2>خلاصه</h2>
            <p>{drug.summary}</p>

            <h2>فارماکوکینتیک</h2>
            <p>{drug.pharmacokinetics}</p>

            <h2>موارد مصرف</h2>
            <ul>
              {drug.indications.map((item, index) => <li key={index}>{item}</li>)}
            </ul>

            <h2>موارد منع مصرف</h2>
            <ul>
              {drug.contraindications.map((item, index) => <li key={index}>{item}</li>)}
            </ul>

            <h2>هشدارها</h2>
            <ul>
              {drug.warnings.map((item, index) => <li key={index}>{item}</li>)}
            </ul>

            <h2>عوارض جانبی</h2>
            <ul>
              {drug.sideEffects.map((item, index) => <li key={index}>{item}</li>)}
            </ul>

            <h2>نحوه مصرف</h2>
            <p>{drug.dosage}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DrugDetail;
