export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  phone?: string;
  address?: string;
  avatarUrl?: string;
}

// Drug/Product type used across drug information pages
export interface Product {
  _id: string;
  name: string;
  englishName?: string;
  brandName?: string;
  manufacturer?: string;
  imageUrl?: string;
  generalCategory?: string;
  summary?: string;
  introduction?: string;
  mechanism?: string;
  pharmacokinetics?: {
    absorption?: string;
    distribution?: string;
    metabolism?: string;
    eliminationHalfLife?: string;
    proteinBinding?: string;
  };
  indications?: string | string[];
  contraindications?: string | string[];
  warnings?: string | string[];
  sideEffects?: string | string[];
  drugInteractions?: string;
  dosage?: string;
  dosageForms?: string[];
}
