
import React, { useState, useEffect } from 'react';
import { searchProducts, getProductById } from '../services/productService';
import type { Product } from '../types';
import '../styles/DrugInformation.css';

const DrugInformation: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [selectedDrug, setSelectedDrug] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (searchTerm.length > 2) {
      const delayDebounceFn = setTimeout(async () => {
        setLoading(true);
        setError(null);
        try {
          const data = await searchProducts(searchTerm);
          setSearchResults(data);
        } catch (err) {
          setError('خطا در دریافت فهرست داروها.');
          console.error(err);
        }
        setLoading(false);
      }, 300);

      return () => clearTimeout(delayDebounceFn);
    } else {
      setSearchResults([]);
    }
  }, [searchTerm]);

  const handleSelectDrug = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProductById(id);
      setSelectedDrug(data);
      setSearchResults([]); 
      setSearchTerm('');
    } catch (err) {
      setError('خطا در دریافت جزئیات دارو.');
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <div className="drug-info-container">
      <h1>اطلاعات دارویی</h1>
      <div className="search-bar-container">
        <input
          type="text"
          placeholder="جستجوی دارو..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        {loading && <div className="loader"></div>}
        {searchResults.length > 0 && (
          <ul className="search-results-list">
            {searchResults.map((drug) => (
              <li key={drug._id} onClick={() => handleSelectDrug(drug._id)}>
                {drug.name} ({drug.englishName})
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="error-message">{error}</p>}

      {selectedDrug && (
        <div className="drug-details-card">
          <h2>{selectedDrug.name}</h2>
          <p><strong>نام انگلیسی:</strong> {selectedDrug.englishName}</p>
          <p><strong>نام تجاری:</strong> {selectedDrug.brandName}</p>
          <p><strong>تولیدکننده:</strong> {selectedDrug.manufacturer}</p>
          
          {selectedDrug.imageUrl && 
            <img src={selectedDrug.imageUrl} alt={selectedDrug.name} className="drug-image" />
          }

          <h4>معرفی</h4>
          <p>{selectedDrug.introduction}</p>

          <h4>مکانیزم اثر</h4>
          <p>{selectedDrug.mechanism}</p>

          <h4>فارماکوکینتیک</h4>
          <ul>
            <li><strong>جذب:</strong> {selectedDrug.pharmacokinetics?.absorption}</li>
            <li><strong>توزیع:</strong> {selectedDrug.pharmacokinetics?.distribution}</li>
            <li><strong>متابولیسم:</strong> {selectedDrug.pharmacokinetics?.metabolism}</li>
            <li><strong>نیمه‌عمر حذف:</strong> {selectedDrug.pharmacokinetics?.eliminationHalfLife}</li>
            <li><strong>اتصال به پروتئین:</strong> {selectedDrug.pharmacokinetics?.proteinBinding}</li>
          </ul>

          <h4>موارد مصرف</h4>
          <p>{selectedDrug.indications}</p>

          <h4>عوارض جانبی</h4>
          <p>{selectedDrug.sideEffects}</p>

          <h4>تداخلات دارویی</h4>
          <p>{selectedDrug.drugInteractions}</p>

          <h4>اشکال دارویی</h4>
          <ul>
            {selectedDrug.dosageForms?.map((form, index) => (
              <li key={index}>{form}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default DrugInformation;
