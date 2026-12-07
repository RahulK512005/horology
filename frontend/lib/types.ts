export type ProductImageView = {
  url: string;
  alt: string;
  position: number;
};

export type ReviewView = {
  id: string;
  author: string;
  rating: number;
  body: string;
  createdAt: string;
};

export type ProductView = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  categoryId: string;
  audience: string;
  description: string;
  price: number;
  discountPrice: number | null;
  stock: number;
  movement: string;
  caseMaterial: string;
  caseDiameter: number;
  strapMaterial: string;
  dialColor: string;
  waterResistance: string;
  featured: boolean;
  newArrival: boolean;
  active: boolean;
  rating: number;
  createdAt: string;
  updatedAt: string;
  category: { name: string; slug: string };
  images: ProductImageView[];
  reviews: ReviewView[];
};

export type CategoryView = {
  id: string;
  name: string;
  slug: string;
};

export type UserView = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export type AddressView = {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  createdAt: string;
};

export type OrderItemView = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

export type OrderView = {
  id: string;
  status: string;
  total: number;
  createdAt: string;
  items?: OrderItemView[];
};

export type AdminMetrics = {
  revenue: number;
  orders: number;
  customers: number;
  products: number;
  lowStock: number;
};
