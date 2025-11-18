import api from './api';

export interface IranDrug {
  id: number;
  genericName: string;
  genericNameFa?: string;
  brandName?: string;
  brandNameFa?: string;
  dosageForm?: string;
  administrationRoute?: string;
  supplier?: string;
  stock?: number;
  price?: number;
  genericCode?: string;
}

export interface IranDrugSearchParams {
  q?: string;
  fields?: string; // CSV of fields to search simultaneously
  dosageForm?: string;
  administrationRoute?: string;
  supplier?: string;
  genericCode?: string;
  idFrom?: number;
  idTo?: number;
  page?: number;
  limit?: number; // backend caps at 200
  useMV?: boolean | string | number; // true|1|yes
}

// Existing helper returning only data array (kept for backward compatibility)
export const searchIranDrugs = async (params: IranDrugSearchParams): Promise<IranDrug[]> => {
  const merged = { page: 1, limit: 200, ...params };
  const response = await api.get('/iran-drugs', { params: merged });
  const payload = response.data;
  const baseData = payload?.data || [];
  // Add mock stock/price for demonstration in UI
  const dataWithMock = baseData.map((p: any) => ({
    ...p,
    stock: Math.floor(Math.random() * 100),
    price: Math.floor(Math.random() * 50000),
  }));
  return Array.isArray(dataWithMock) ? dataWithMock : [];
};

// New helper returning data and pagination metadata (for UI pagination)
export const searchIranDrugsWithMeta = async (
  params: IranDrugSearchParams
): Promise<{ data: IranDrug[]; pagination: { total: number; page: number; pages: number; limit: number }; source?: string }> => {
  const merged = { page: 1, limit: 200, ...params };
  const response = await api.get('/iran-drugs', { params: merged });
  const payload = response.data || {};
  const baseData = payload?.data || [];
  const dataWithMock = baseData.map((p: any) => ({
    ...p,
    stock: Math.floor(Math.random() * 100),
    price: Math.floor(Math.random() * 50000),
  }));
  const pagination = payload?.pagination || { total: dataWithMock.length, page: merged.page || 1, pages: 1, limit: merged.limit || 200 };
  return { data: dataWithMock, pagination, source: payload?.source };
};

export const iranDrugService = {
  searchIranDrugs,
  searchIranDrugsWithMeta,
};
