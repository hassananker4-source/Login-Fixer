import { useMutation, useQuery } from "@tanstack/react-query";

export type User = {
  id: string;
  email: string;
  name: string;
  role: "cms_admin" | "store_admin";
  storeId: string | null;
  createdAt: string;
};

export type Store = {
  id: string;
  name: string;
  location: string;
  contactEmail: string;
  status: "active" | "inactive";
  createdAt: string;
  updatedAt: string;
};

export type Category = {
  id: string;
  storeId: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Product = {
  id: string;
  storeId: string;
  categoryId: string;
  name: string;
  price: number;
  rentalPrice: number;
  sizes: string[];
  description: string;
  images: string[];
  status: "available" | "rented" | "maintenance";
  createdAt: string;
  updatedAt: string;
};

export type CreateStoreBody = Omit<Store, "id" | "createdAt" | "updatedAt">;
export type UpdateStoreBody = Partial<CreateStoreBody>;

type DummyState = {
  users: Array<User & { password: string }>;
  stores: Store[];
  categories: Category[];
  products: Product[];
};

const STORAGE_KEY = "atelier-dummy-data";

const now = () => new Date().toISOString();
const id = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const initialState: DummyState = {
  users: [
    {
      id: "user-cms",
      email: "cms@demo.com",
      password: "password123",
      name: "CMS Admin",
      role: "cms_admin",
      storeId: null,
      createdAt: now(),
    },
    {
      id: "user-store",
      email: "store@demo.com",
      password: "password123",
      name: "Store Admin",
      role: "store_admin",
      storeId: "store-downtown",
      createdAt: now(),
    },
  ],
  stores: [
    {
      id: "store-downtown",
      name: "Atelier Downtown",
      location: "Dubai Mall",
      contactEmail: "store@demo.com",
      status: "active",
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "store-marina",
      name: "Atelier Marina",
      location: "Dubai Marina",
      contactEmail: "marina@demo.com",
      status: "active",
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "store-jumeirah",
      name: "Atelier Jumeirah",
      location: "Jumeirah Beach Road",
      contactEmail: "jumeirah@demo.com",
      status: "inactive",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  categories: [
    {
      id: "cat-evening",
      storeId: "store-downtown",
      name: "Evening Dresses",
      description: "Elegant gowns for formal dinners and gala nights.",
      icon: "Evening",
      sortOrder: 1,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "cat-bridal",
      storeId: "store-downtown",
      name: "Bridal",
      description: "Wedding, engagement, and bridal party dresses.",
      icon: "Bridal",
      sortOrder: 2,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "cat-cocktail",
      storeId: "store-downtown",
      name: "Cocktail",
      description: "Short and midi dresses for special occasions.",
      icon: "Party",
      sortOrder: 3,
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "cat-marina-evening",
      storeId: "store-marina",
      name: "Marina Evening",
      description: "Waterfront event gowns and evening wear.",
      icon: "Marina",
      sortOrder: 1,
      createdAt: now(),
      updatedAt: now(),
    },
  ],
  products: [
    {
      id: "prod-silk-gown",
      storeId: "store-downtown",
      categoryId: "cat-evening",
      name: "Silk Evening Gown",
      price: 850,
      rentalPrice: 120,
      sizes: ["S", "M", "L"],
      description: "Floor-length silk gown with refined drape.",
      images: [],
      status: "available",
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "prod-lace-bridal",
      storeId: "store-downtown",
      categoryId: "cat-bridal",
      name: "Lace Bridal Dress",
      price: 2400,
      rentalPrice: 350,
      sizes: ["M", "L"],
      description: "Classic bridal lace silhouette.",
      images: [],
      status: "available",
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "prod-pleated-midi",
      storeId: "store-downtown",
      categoryId: "cat-cocktail",
      name: "Pleated Midi Dress",
      price: 320,
      rentalPrice: 55,
      sizes: ["XS", "S", "M"],
      description: "Versatile midi dress for daytime events.",
      images: [],
      status: "rented",
      createdAt: now(),
      updatedAt: now(),
    },
    {
      id: "prod-marina-gown",
      storeId: "store-marina",
      categoryId: "cat-marina-evening",
      name: "Pearl Marina Gown",
      price: 980,
      rentalPrice: 150,
      sizes: ["S", "M"],
      description: "A polished gown reserved for Marina boutique clients.",
      images: [],
      status: "maintenance",
      createdAt: now(),
      updatedAt: now(),
    },
  ],
};

function loadState(): DummyState {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initialState));
    return structuredClone(initialState);
  }
  return JSON.parse(raw) as DummyState;
}

function saveState(state: DummyState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function publicUser(user: User & { password: string }): User {
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

function paginate<T>(items: T[], page = 1, limit = 20) {
  const total = items.length;
  const offset = (page - 1) * limit;
  return { data: items.slice(offset, offset + limit), total, page, limit };
}

export function useLogin() {
  return useMutation({
    mutationFn: async ({ data }: { data: { email: string; password: string } }) => {
      const state = loadState();
      const user = state.users.find(
        (item) =>
          item.email.toLowerCase() === data.email.toLowerCase() &&
          item.password === data.password,
      );

      if (!user) {
        throw { error: { message: "Invalid email or password" } };
      }

      return {
        user: publicUser(user),
        token: `dummy-token-${user.id}`,
      };
    },
  });
}

export function useLogout() {
  return useMutation({ mutationFn: async () => ({ message: "Logged out" }) });
}

export const getListStoresQueryKey = () => ["dummy", "stores"];
export const getListCategoriesQueryKey = (storeId?: string) => ["dummy", "categories", storeId];
export const getListProductsQueryKey = (storeId?: string) => ["dummy", "products", storeId];

export function useListStores(params: { page?: number; limit?: number; search?: string; status?: Store["status"] } = {}) {
  return useQuery({
    queryKey: [...getListStoresQueryKey(), params],
    queryFn: async () => {
      const state = loadState();
      let stores = [...state.stores];
      if (params.search) {
        const search = params.search.toLowerCase();
        stores = stores.filter((store) => store.name.toLowerCase().includes(search) || store.location.toLowerCase().includes(search));
      }
      if (params.status) {
        stores = stores.filter((store) => store.status === params.status);
      }
      return paginate(stores, params.page, params.limit);
    },
  });
}

export function useCreateStore() {
  return useMutation({
    mutationFn: async ({ data }: { data: CreateStoreBody }) => {
      const state = loadState();
      const store: Store = { id: id("store"), ...data, createdAt: now(), updatedAt: now() };
      state.stores.unshift(store);
      saveState(state);
      return store;
    },
  });
}

export function useUpdateStore() {
  return useMutation({
    mutationFn: async ({ storeId, data }: { storeId: string; data: UpdateStoreBody }) => {
      const state = loadState();
      const store = state.stores.find((item) => item.id === storeId);
      if (!store) throw new Error("Store not found");
      Object.assign(store, data, { updatedAt: now() });
      saveState(state);
      return store;
    },
  });
}

export function useDeleteStore() {
  return useMutation({
    mutationFn: async ({ storeId }: { storeId: string }) => {
      const state = loadState();
      state.stores = state.stores.filter((store) => store.id !== storeId);
      state.categories = state.categories.filter((category) => category.storeId !== storeId);
      state.products = state.products.filter((product) => product.storeId !== storeId);
      saveState(state);
      return { message: "Store deleted" };
    },
  });
}

export function useUpdateStoreStatus() {
  return useMutation({
    mutationFn: async ({ storeId, data }: { storeId: string; data: { status: Store["status"] } }) => {
      const state = loadState();
      const store = state.stores.find((item) => item.id === storeId);
      if (!store) throw new Error("Store not found");
      store.status = data.status;
      store.updatedAt = now();
      saveState(state);
      return store;
    },
  });
}

export function useListCategories(storeId: string, _params: { sortOrder?: string } = {}, options?: { query?: { enabled?: boolean } }) {
  return useQuery({
    queryKey: [...getListCategoriesQueryKey(storeId), _params],
    enabled: options?.query?.enabled ?? true,
    queryFn: async () => {
      const state = loadState();
      const categories = state.categories
        .filter((category) => category.storeId === storeId)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      return { data: categories, total: categories.length, page: 1, limit: categories.length };
    },
  });
}

export function useCreateCategory() {
  return useMutation({
    mutationFn: async ({ storeId, data }: { storeId: string; data: Omit<Category, "id" | "storeId" | "createdAt" | "updatedAt"> }) => {
      const state = loadState();
      const category: Category = { id: id("cat"), storeId, ...data, createdAt: now(), updatedAt: now() };
      state.categories.push(category);
      saveState(state);
      return category;
    },
  });
}

export function useUpdateCategory() {
  return useMutation({
    mutationFn: async ({ categoryId, data }: { storeId: string; categoryId: string; data: Partial<Category> }) => {
      const state = loadState();
      const category = state.categories.find((item) => item.id === categoryId);
      if (!category) throw new Error("Category not found");
      Object.assign(category, data, { updatedAt: now() });
      saveState(state);
      return category;
    },
  });
}

export function useDeleteCategory() {
  return useMutation({
    mutationFn: async ({ categoryId }: { storeId: string; categoryId: string }) => {
      const state = loadState();
      state.categories = state.categories.filter((category) => category.id !== categoryId);
      state.products = state.products.filter((product) => product.categoryId !== categoryId);
      saveState(state);
      return { message: "Category deleted" };
    },
  });
}

export function useListProducts(storeId: string, params: { page?: number; limit?: number; search?: string; categoryId?: string; status?: Product["status"] } = {}, options?: { query?: { enabled?: boolean } }) {
  return useQuery({
    queryKey: [...getListProductsQueryKey(storeId), params],
    enabled: options?.query?.enabled ?? true,
    queryFn: async () => {
      const state = loadState();
      let products = state.products.filter((product) => product.storeId === storeId);
      if (params.search) {
        const search = params.search.toLowerCase();
        products = products.filter((product) => product.name.toLowerCase().includes(search));
      }
      if (params.categoryId) products = products.filter((product) => product.categoryId === params.categoryId);
      if (params.status) products = products.filter((product) => product.status === params.status);
      return paginate(products, params.page, params.limit);
    },
  });
}

export function useCreateProduct() {
  return useMutation({
    mutationFn: async ({ storeId, data }: { storeId: string; data: Omit<Product, "id" | "storeId" | "createdAt" | "updatedAt"> }) => {
      const state = loadState();
      const product: Product = { id: id("prod"), storeId, ...data, createdAt: now(), updatedAt: now() };
      state.products.unshift(product);
      saveState(state);
      return product;
    },
  });
}

export function useUpdateProduct() {
  return useMutation({
    mutationFn: async ({ productId, data }: { storeId: string; productId: string; data: Partial<Product> }) => {
      const state = loadState();
      const product = state.products.find((item) => item.id === productId);
      if (!product) throw new Error("Product not found");
      Object.assign(product, data, { updatedAt: now() });
      saveState(state);
      return product;
    },
  });
}

export function useDeleteProduct() {
  return useMutation({
    mutationFn: async ({ productId }: { storeId: string; productId: string }) => {
      const state = loadState();
      state.products = state.products.filter((product) => product.id !== productId);
      saveState(state);
      return { message: "Product deleted" };
    },
  });
}

export function useUpdateProductStatus() {
  return useMutation({
    mutationFn: async ({ productId, data }: { storeId: string; productId: string; data: { status: Product["status"] } }) => {
      const state = loadState();
      const product = state.products.find((item) => item.id === productId);
      if (!product) throw new Error("Product not found");
      product.status = data.status;
      product.updatedAt = now();
      saveState(state);
      return product;
    },
  });
}

function storeRevenue(products: Product[]) {
  return products.reduce((sum, product) => sum + product.price * 0.16 + product.rentalPrice * (product.status === "rented" ? 14 : 4), 0);
}

export function useGetGlobalAnalytics(_params?: { startDate?: string; endDate?: string }) {
  return useQuery({
    queryKey: ["dummy", "global-analytics", _params],
    queryFn: async () => {
      const state = loadState();
      return {
        totalRevenue: Math.round(storeRevenue(state.products)),
        totalStores: state.stores.length,
        activeStores: state.stores.filter((store) => store.status === "active").length,
        activeProducts: state.products.filter((product) => product.status !== "maintenance").length,
        rentalPurchaseRatio: 1.75,
      };
    },
  });
}

export function useGetGlobalMonthlyTrends() {
  return useQuery({
    queryKey: ["dummy", "global-monthly-trends"],
    queryFn: async () => [
      { month: "Nov", revenue: 18400 },
      { month: "Dec", revenue: 22800 },
      { month: "Jan", revenue: 19600 },
      { month: "Feb", revenue: 25100 },
      { month: "Mar", revenue: 27400 },
      { month: "Apr", revenue: 31200 },
    ],
  });
}

export function useGetTopStores() {
  return useQuery({
    queryKey: ["dummy", "top-stores"],
    queryFn: async () => {
      const state = loadState();
      return state.stores.map((store) => ({
        storeId: store.id,
        storeName: store.name,
        revenue: Math.round(storeRevenue(state.products.filter((product) => product.storeId === store.id))),
      }));
    },
  });
}

export function useGetStoreAnalytics(storeId: string, options?: { query?: { enabled?: boolean } }) {
  return useQuery({
    queryKey: ["dummy", "store-analytics", storeId],
    enabled: options?.query?.enabled ?? true,
    queryFn: async () => {
      const state = loadState();
      const products = state.products.filter((product) => product.storeId === storeId);
      return {
        totalDresses: products.length,
        totalCategories: state.categories.filter((category) => category.storeId === storeId).length,
        rentalRequests: products.filter((product) => product.status === "rented").length * 4 + 8,
        pendingRequests: products.filter((product) => product.status === "available").length + 3,
        availableCount: products.filter((product) => product.status === "available").length,
        rentedCount: products.filter((product) => product.status === "rented").length,
        totalRevenue: Math.round(storeRevenue(products)),
      };
    },
  });
}

export function useGetCategoryDistribution(storeId: string, options?: { query?: { enabled?: boolean } }) {
  return useQuery({
    queryKey: ["dummy", "category-distribution", storeId],
    enabled: options?.query?.enabled ?? true,
    queryFn: async () => {
      const state = loadState();
      const products = state.products.filter((product) => product.storeId === storeId);
      const total = products.length || 1;
      return state.categories
        .filter((category) => category.storeId === storeId)
        .map((category) => {
          const productCount = products.filter((product) => product.categoryId === category.id).length;
          return {
            categoryId: category.id,
            categoryName: category.name,
            productCount,
            percentage: (productCount / total) * 100,
          };
        });
    },
  });
}

export function useGetInventoryStatus(storeId: string, options?: { query?: { enabled?: boolean } }) {
  return useQuery({
    queryKey: ["dummy", "inventory-status", storeId],
    enabled: options?.query?.enabled ?? true,
    queryFn: async () => {
      const products = loadState().products.filter((product) => product.storeId === storeId);
      return {
        available: products.filter((product) => product.status === "available").length,
        rented: products.filter((product) => product.status === "rented").length,
        maintenance: products.filter((product) => product.status === "maintenance").length,
      };
    },
  });
}