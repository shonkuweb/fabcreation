import fs from "fs";
import path from "path";

export interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  retailPrice?: number;
  wholesalePrice?: number;
  channel?: "both" | "wholesale" | "retail";
  category: string;
  image: string;
  images?: string[];
  video?: string;
  wholesaleMinQty?: number;
  stock: number;
  metal: string;
  target: string;
  occasion: string;
  rating: number;
  reviewsCount: number;
  subtitle: string;
  description?: string;
  featured: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  image?: string;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  wholesaleMinQty?: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  orderType: "wholesale" | "retail";
  customerMobile: string;
  customerName?: string;
  customerEmail?: string;
  shippingAddress?: UserAddress | {
    contactName?: string;
    phone?: string;
    addressLine: string;
    city: string;
    state: string;
    pincode: string;
    businessName?: string;
    gstin?: string;
  };
  quickNote?: string;
  items: OrderItem[];
  subtotal: number;
  gst: number;
  shipping: number;
  total: number;
  status: "Confirmed" | "Packing" | "Dispatched" | "Delivered";
  paymentStatus?: "pending" | "paid" | "failed";
  paymentMethod?: "razorpay" | "cod" | "manual";
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  createdAt: string;
}

export interface UserAddress {
  id: string;
  businessName?: string;
  contactName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  gstin?: string;
}

export interface RetailUser {
  id: string;
  name: string;
  email: string;
  mobile?: string;
  addresses: UserAddress[];
  createdAt: string;
  updatedAt: string;
}

export interface WholesaleUser {
  id: string;
  name: string;
  businessName: string;
  mobile: string;
  email: string;
  gstin?: string;
  instagramId?: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  addresses: UserAddress[];
  createdAt: string;
  updatedAt: string;
}

export interface UserAccount {
  id: string;
  accountType: "wholesale" | "retail";
  mobile: string;
  name: string;
  email?: string;
  companyName?: string;
  gstin?: string;
  addresses: UserAddress[];
  createdAt: string;
  updatedAt: string;
}

export interface DbCart {
  id: string;
  accountType: "wholesale" | "retail";
  userKey: string; // mobile or guest id
  items: OrderItem[];
  updatedAt: string;
}

export interface DbWishlist {
  id: string;
  accountType: "wholesale" | "retail";
  userKey: string;
  productIds: string[];
  updatedAt: string;
}

export interface WholesaleApplication {
  id: string;
  name: string;
  businessName: string;
  email: string;
  instagramId?: string;
  mobile: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export * from "./settings";
import { StoreSettings, defaultSettings } from "./settings";

export interface DatabaseData {
  products: Product[];
  categories: Category[];
  orders: Order[];
  retailUsers: RetailUser[];
  wholesaleUsers: WholesaleUser[];
  users: UserAccount[];
  carts: DbCart[];
  wishlists: DbWishlist[];
  wholesaleApplications: WholesaleApplication[];
  settings?: StoreSettings;
}

const DB_DIR = process.env.DATABASE_DIR
  ? path.resolve(process.env.DATABASE_DIR)
  : path.resolve(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "database.json");

// Initial Seed Data
const defaultData: DatabaseData = {
  products: [],
  categories: [],
  orders: [],
  retailUsers: [],
  wholesaleUsers: [],
  users: [],
  carts: [],
  wishlists: [],
  wholesaleApplications: [],
  settings: { ...defaultSettings },
};

// In-memory RAM cache for 0ms read operations
let cachedDb: DatabaseData | null = null;

// Ensure database file exists and load into memory
function getDb(): DatabaseData {
  if (cachedDb) {
    return cachedDb;
  }

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true, mode: 0o777 });
  }

  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData, null, 2), "utf-8");
    cachedDb = { ...defaultData };
    return cachedDb;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    const rawProducts = Array.isArray(parsed.products) ? parsed.products : [];
    const normalizedProducts: Product[] = rawProducts.map((p: any) => {
      const rPrice =
        typeof p.retailPrice === "number"
          ? p.retailPrice
          : typeof p.price === "number"
          ? p.price
          : 0;
      const wPrice =
        typeof p.wholesalePrice === "number"
          ? p.wholesalePrice
          : typeof p.price === "number"
          ? p.price
          : 0;
      return {
        ...p,
        channel: p.channel || "both",
        wholesaleMinQty:
          typeof p.wholesaleMinQty === "number" && p.wholesaleMinQty > 0
            ? Math.floor(p.wholesaleMinQty)
            : typeof p.minQuantity === "number" && p.minQuantity > 0
            ? Math.floor(p.minQuantity)
            : 1,
        retailPrice: rPrice,
        wholesalePrice: wPrice,
        price: rPrice || wPrice || 0,
      };
    });

    const rawOrders = Array.isArray(parsed.orders) ? parsed.orders : [];
    const normalizedOrders: Order[] = rawOrders.map((o: any) => ({
      ...o,
      orderType: o.orderType || "retail",
      status: !o.status || o.status === "Pending" ? "Confirmed" : o.status,
    }));

    // Retail Users Table
    let retailUsers: RetailUser[] = [];
    if (Array.isArray(parsed.retailUsers)) {
      retailUsers = parsed.retailUsers;
    } else if (Array.isArray(parsed.users)) {
      retailUsers = parsed.users
        .filter((u: any) => u.accountType === "retail")
        .map((u: any) => ({
          id: u.id || `ret-usr-${Date.now()}`,
          name: u.name || "Customer",
          email: u.email || u.mobile || "",
          mobile: u.mobile || "",
          addresses: Array.isArray(u.addresses) ? u.addresses : [],
          createdAt: u.createdAt || new Date().toISOString(),
          updatedAt: u.updatedAt || new Date().toISOString(),
        }));
    }

    // Wholesale Users Table
    let wholesaleUsers: WholesaleUser[] = [];
    if (Array.isArray(parsed.wholesaleUsers)) {
      wholesaleUsers = parsed.wholesaleUsers;
    } else if (Array.isArray(parsed.wholesaleApplications)) {
      wholesaleUsers = parsed.wholesaleApplications.map((a: any) => ({
        id: a.id || `ws-usr-${Date.now()}`,
        name: a.name || "",
        businessName: a.businessName || "",
        mobile: a.mobile || "",
        email: a.email || "",
        gstin: a.gstin || "",
        instagramId: a.instagramId || "",
        status: a.status || "pending",
        rejectionReason: a.rejectionReason,
        addresses: [],
        createdAt: a.createdAt || new Date().toISOString(),
        updatedAt: a.updatedAt || new Date().toISOString(),
      }));
    }

    cachedDb = {
      products: normalizedProducts,
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      orders: normalizedOrders,
      retailUsers,
      wholesaleUsers,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      carts: Array.isArray(parsed.carts) ? parsed.carts : [],
      wishlists: Array.isArray(parsed.wishlists) ? parsed.wishlists : [],
      wholesaleApplications: Array.isArray(parsed.wholesaleApplications)
        ? parsed.wholesaleApplications
        : [],
      settings: parsed.settings ? { ...defaultSettings, ...parsed.settings } : { ...defaultSettings },
    };
    return cachedDb;
  } catch {
    cachedDb = {
      products: [],
      categories: [],
      orders: [],
      retailUsers: [],
      wholesaleUsers: [],
      users: [],
      carts: [],
      wishlists: [],
      wholesaleApplications: [],
      settings: { ...defaultSettings },
    };
    return cachedDb;
  }
}

function saveDb(data: DatabaseData): void {
  // Update RAM cache immediately for 0ms read and consistency
  cachedDb = data;
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true, mode: 0o777 });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`[DB Error] Failed to write database to ${DB_FILE}:`, err);
    try {
      if (fs.existsSync(DB_FILE)) {
        fs.chmodSync(DB_FILE, 0o666);
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
    } catch (retryErr) {
      console.warn(`[DB Warning] Retained changes in RAM cache due to disk write issue:`, retryErr);
    }
  }
}

// ---------------- PRODUCTS ----------------
export function getProducts(): Product[] {
  return getDb().products;
}

export function getProductById(id: string): Product | undefined {
  return getDb().products.find((p) => p.id === id);
}

export function createProduct(productData: Omit<Product, "id" | "createdAt">): Product {
  const db = getDb();
  const retailPrice = Number(productData.retailPrice ?? productData.price ?? 0);
  const wholesalePrice = Number(productData.wholesalePrice ?? productData.price ?? retailPrice ?? 0);

  let images = Array.isArray(productData.images)
    ? productData.images.filter(Boolean)
    : [];
  if (images.length === 0 && productData.image) {
    images = [productData.image];
  }
  const primaryImage =
    images[0] ||
    productData.image ||
    "https://pub-ce8688bc6c654bcfb99716f7c9373bcd.r2.dev/fab-creations/products/moon-necklace.jpg";
  if (images.length === 0) {
    images = [primaryImage];
  }

  const wholesaleMinQty =
    typeof productData.wholesaleMinQty === "number" && productData.wholesaleMinQty > 0
      ? Math.floor(productData.wholesaleMinQty)
      : 1;

  const newProduct: Product = {
    ...productData,
    image: primaryImage,
    images,
    wholesaleMinQty,
    description: productData.description ? String(productData.description).trim() : undefined,
    retailPrice,
    wholesalePrice,
    channel: productData.channel || "both",
    price: retailPrice || wholesalePrice,
    id: `prod-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  db.products.unshift(newProduct);
  saveDb(db);
  return newProduct;
}

export function updateProduct(id: string, updates: Partial<Product>): Product | null {
  const db = getDb();
  const index = db.products.findIndex((p) => p.id === id);
  if (index === -1) return null;

  const current = db.products[index];
  const nextRetail = updates.retailPrice !== undefined ? Number(updates.retailPrice) : current.retailPrice;
  const nextWholesale = updates.wholesalePrice !== undefined ? Number(updates.wholesalePrice) : current.wholesalePrice;
  const nextPrice = nextRetail ?? nextWholesale ?? updates.price ?? current.price;
  const nextWholesaleMinQty =
    updates.wholesaleMinQty !== undefined
      ? Math.max(1, Math.floor(Number(updates.wholesaleMinQty) || 1))
      : current.wholesaleMinQty || 1;

  let images = updates.images !== undefined ? updates.images : current.images;
  if (Array.isArray(images)) {
    images = images.filter(Boolean);
  }
  let primaryImage = updates.image ?? current.image;
  if (images && images.length > 0) {
    primaryImage = images[0];
  } else if (primaryImage) {
    images = [primaryImage];
  }

  db.products[index] = {
    ...current,
    ...updates,
    image: primaryImage,
    images,
    wholesaleMinQty: nextWholesaleMinQty,
    description:
      updates.description !== undefined
        ? updates.description
          ? String(updates.description).trim()
          : undefined
        : current.description,
    retailPrice: nextRetail,
    wholesalePrice: nextWholesale,
    price: nextPrice,
    channel: updates.channel || current.channel || "both",
  };
  saveDb(db);
  return db.products[index];
}

export function deleteProduct(id: string): boolean {
  const db = getDb();
  const initialLength = db.products.length;
  db.products = db.products.filter((p) => p.id !== id);
  if (db.products.length !== initialLength) {
    saveDb(db);
    return true;
  }
  return false;
}

// ---------------- CATEGORIES ----------------
export function getCategories(): Category[] {
  return getDb().categories;
}

export function createCategory(name: string, image?: string): Category {
  const db = getDb();
  const trimmed = name.trim();
  const existing = db.categories.find(
    (c) => c.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (existing) {
    if (image !== undefined && image !== existing.image) {
      existing.image = image;
      saveDb(db);
    }
    return existing;
  }

  const newCategory: Category = {
    id: `cat-${Date.now()}`,
    name: trimmed,
    image: image || "",
    createdAt: new Date().toISOString(),
  };
  db.categories.push(newCategory);
  saveDb(db);
  return newCategory;
}

export function updateCategory(
  id: string,
  updates: Partial<Pick<Category, "name" | "image">>
): Category | null {
  const db = getDb();
  const cat = db.categories.find((c) => c.id === id);
  if (!cat) return null;
  if (updates.name !== undefined) cat.name = updates.name.trim();
  if (updates.image !== undefined) cat.image = updates.image.trim();
  saveDb(db);
  return cat;
}

export function deleteCategory(id: string): boolean {
  const db = getDb();
  const initialLength = db.categories.length;
  db.categories = db.categories.filter((c) => c.id !== id);
  if (db.categories.length !== initialLength) {
    saveDb(db);
    return true;
  }
  return false;
}

// ---------------- ORDERS ----------------
export function getOrders(orderType?: "wholesale" | "retail", customerMobile?: string): Order[] {
  let list = getDb().orders;
  if (orderType) {
    list = list.filter((o) => o.orderType === orderType);
  }
  if (customerMobile) {
    list = list.filter((o) => o.customerMobile === customerMobile);
  }
  return list;
}

export function createOrder(orderData: Omit<Order, "id" | "orderNumber" | "createdAt">): Order {
  const db = getDb();
  const orderNumber = `FC-${1000 + db.orders.length + 1}`;
  const newOrder: Order = {
    ...orderData,
    status: !orderData.status || (orderData.status as string) === "Pending" ? "Confirmed" : orderData.status,
    orderType: orderData.orderType || "retail",
    id: `ord-${Date.now()}`,
    orderNumber,
    createdAt: new Date().toISOString(),
  };
  db.orders.unshift(newOrder);
  saveDb(db);
  return newOrder;
}

export function updateOrderStatus(
  id: string,
  status: "Confirmed" | "Packing" | "Dispatched" | "Delivered"
): Order | null {
  const db = getDb();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return null;

  order.status = status;
  saveDb(db);
  return order;
}

export function deleteOrder(id: string): boolean {
  const db = getDb();
  const initialLength = db.orders.length;
  db.orders = db.orders.filter((o) => o.id !== id);
  if (db.orders.length !== initialLength) {
    saveDb(db);
    return true;
  }
  return false;
}

// ---------------- RETAIL USERS (SEPARATE DATABASE TABLE) ----------------
export function getRetailUsers(): RetailUser[] {
  return getDb().retailUsers || [];
}

export function getRetailUserByEmail(email: string): RetailUser | null {
  const db = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const user = (db.retailUsers || []).find(
    (u) => (u.email || "").trim().toLowerCase() === cleanEmail
  );
  return user || null;
}

export function getRetailUserById(id: string): RetailUser | null {
  const db = getDb();
  return (db.retailUsers || []).find((u) => u.id === id) || null;
}

export function upsertRetailUser(data: {
  name: string;
  email: string;
  mobile?: string;
  addresses?: UserAddress[];
}): RetailUser {
  const db = getDb();
  db.retailUsers = db.retailUsers || [];
  const cleanEmail = (data.email || "").trim().toLowerCase();
  const now = new Date().toISOString();

  const index = db.retailUsers.findIndex(
    (u) => (u.email || "").trim().toLowerCase() === cleanEmail
  );

  if (index > -1) {
    const existing = db.retailUsers[index];
    const updated: RetailUser = {
      ...existing,
      name: data.name.trim() || existing.name,
      mobile: data.mobile?.trim() || existing.mobile || "",
      addresses: Array.isArray(data.addresses) ? data.addresses : existing.addresses,
      updatedAt: now,
    };
    db.retailUsers[index] = updated;
    saveDb(db);
    return updated;
  }

  const newUser: RetailUser = {
    id: `ret-usr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    name: data.name.trim() || "Retail Customer",
    email: cleanEmail,
    mobile: data.mobile?.trim() || "",
    addresses: Array.isArray(data.addresses) ? data.addresses : [],
    createdAt: now,
    updatedAt: now,
  };
  db.retailUsers.push(newUser);
  saveDb(db);
  return newUser;
}

export function deleteRetailUser(id: string): boolean {
  const db = getDb();
  db.retailUsers = db.retailUsers || [];
  const beforeLen = db.retailUsers.length;
  db.retailUsers = db.retailUsers.filter((u) => u.id !== id);
  if (db.retailUsers.length !== beforeLen) {
    saveDb(db);
    return true;
  }
  return false;
}

// ---------------- UNIFIED BRIDGE FOR COMPATIBILITY ----------------
export function getUserAccount(
  accountType: "wholesale" | "retail",
  key: string
): UserAccount | null {
  const db = getDb();
  const cleanKey = key.trim().toLowerCase();

  if (accountType === "retail") {
    const retUser = (db.retailUsers || []).find(
      (u) =>
        (u.email || "").trim().toLowerCase() === cleanKey ||
        (u.mobile || "").trim() === cleanKey
    );
    if (!retUser) return null;
    return {
      id: retUser.id,
      accountType: "retail",
      name: retUser.name,
      email: retUser.email,
      mobile: retUser.mobile || retUser.email,
      addresses: retUser.addresses || [],
      createdAt: retUser.createdAt,
      updatedAt: retUser.updatedAt,
    };
  } else {
    const cleanMobile = key.replace(/\D/g, "");
    const wsUser = (db.wholesaleUsers || []).find(
      (u) =>
        u.mobile.replace(/\D/g, "") === cleanMobile ||
        (u.email || "").trim().toLowerCase() === cleanKey
    );
    if (!wsUser) return null;
    return {
      id: wsUser.id,
      accountType: "wholesale",
      name: wsUser.name,
      companyName: wsUser.businessName,
      email: wsUser.email,
      mobile: wsUser.mobile,
      gstin: wsUser.gstin,
      addresses: wsUser.addresses || [],
      createdAt: wsUser.createdAt,
      updatedAt: wsUser.updatedAt,
    };
  }
}

export function upsertUserAccount(
  accountType: "wholesale" | "retail",
  key: string,
  data: Partial<UserAccount>
): UserAccount {
  if (accountType === "retail") {
    const email = data.email || (key.includes("@") ? key : "");
    const updated = upsertRetailUser({
      name: data.name || "Retail Customer",
      email: email || key,
      mobile: data.mobile,
      addresses: data.addresses,
    });
    return {
      id: updated.id,
      accountType: "retail",
      name: updated.name,
      email: updated.email,
      mobile: updated.mobile || updated.email,
      addresses: updated.addresses,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  } else {
    const cleanMobile = (data.mobile || key).replace(/\D/g, "");
    const existing = cleanMobile
      ? getWholesaleUserByMobile(cleanMobile)
      : data.email
      ? getWholesaleUserByEmail(data.email)
      : null;

    if (existing) {
      const updated = updateWholesaleUser(existing.id, {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.companyName !== undefined ? { businessName: data.companyName } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.gstin !== undefined ? { gstin: data.gstin } : {}),
        ...(Array.isArray(data.addresses) ? { addresses: data.addresses } : {}),
      })!;
      return {
        id: updated.id,
        accountType: "wholesale",
        name: updated.name,
        companyName: updated.businessName,
        email: updated.email,
        mobile: updated.mobile,
        gstin: updated.gstin,
        addresses: updated.addresses || [],
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      };
    }

    const wsUser = createWholesaleUser({
      name: data.name || "Wholesale Partner",
      businessName: data.companyName || "Wholesale Business",
      email: data.email || "",
      mobile: cleanMobile,
      gstin: data.gstin,
    });
    const finalUser = Array.isArray(data.addresses)
      ? updateWholesaleUser(wsUser.id, { addresses: data.addresses }) || wsUser
      : wsUser;
    return {
      id: finalUser.id,
      accountType: "wholesale",
      name: finalUser.name,
      companyName: finalUser.businessName,
      email: finalUser.email,
      mobile: finalUser.mobile,
      gstin: finalUser.gstin,
      addresses: finalUser.addresses || [],
      createdAt: finalUser.createdAt,
      updatedAt: finalUser.updatedAt,
    };
  }
}

export function mergePrimaryAddress(
  existing: UserAddress[] = [],
  incoming: Omit<UserAddress, "id"> & { id?: string }
): UserAddress[] {
  const normLine = (incoming.addressLine || "").trim().toLowerCase();
  const normPin = (incoming.pincode || "").trim().toLowerCase();
  const primaryAddr: UserAddress = {
    id: incoming.id || `addr-${Date.now()}`,
    contactName: (incoming.contactName || "").trim(),
    phone: (incoming.phone || "").replace(/\D/g, ""),
    addressLine: (incoming.addressLine || "").trim(),
    city: (incoming.city || "").trim(),
    state: (incoming.state || "").trim(),
    pincode: (incoming.pincode || "").trim(),
    ...(incoming.businessName ? { businessName: incoming.businessName.trim() } : {}),
    ...(incoming.gstin ? { gstin: incoming.gstin.trim() } : {}),
  };

  const remaining = (Array.isArray(existing) ? existing : []).filter((a) => {
    const lineMatch = (a.addressLine || "").trim().toLowerCase() === normLine;
    const pinMatch = (a.pincode || "").trim().toLowerCase() === normPin;
    return !(lineMatch && pinMatch);
  });

  return [primaryAddr, ...remaining];
}

export function saveCustomerPrimaryAddress(
  accountType: "retail" | "wholesale",
  identifier: { email?: string; mobile?: string; name?: string },
  address: Omit<UserAddress, "id"> & { id?: string }
): UserAddress[] | null {
  if (!address || !(address.addressLine || "").trim()) return null;

  const cleanEmail = (identifier.email || "").trim().toLowerCase();
  const cleanMobile = (identifier.mobile || "").replace(/\D/g, "");
  const db = getDb();

  if (accountType === "wholesale") {
    db.wholesaleUsers = db.wholesaleUsers || [];
    const idx = db.wholesaleUsers.findIndex(
      (u) =>
        (cleanMobile && u.mobile.replace(/\D/g, "") === cleanMobile) ||
        (cleanEmail && (u.email || "").trim().toLowerCase() === cleanEmail)
    );
    if (idx === -1) return null;
    const merged = mergePrimaryAddress(db.wholesaleUsers[idx].addresses || [], address);
    db.wholesaleUsers[idx].addresses = merged;
    db.wholesaleUsers[idx].updatedAt = new Date().toISOString();
    saveDb(db);
    return merged;
  }

  db.retailUsers = db.retailUsers || [];
  const idx = db.retailUsers.findIndex(
    (u) =>
      (cleanEmail && (u.email || "").trim().toLowerCase() === cleanEmail) ||
      (cleanMobile && (u.mobile || "").replace(/\D/g, "") === cleanMobile)
  );
  const now = new Date().toISOString();

  if (idx > -1) {
    const existing = db.retailUsers[idx];
    const merged = mergePrimaryAddress(existing.addresses || [], address);
    db.retailUsers[idx] = {
      ...existing,
      name: (identifier.name || "").trim() || existing.name,
      mobile: cleanMobile || existing.mobile || "",
      addresses: merged,
      updatedAt: now,
    };
    saveDb(db);
    return merged;
  }

  const fallbackKey = cleanEmail || cleanMobile;
  if (!fallbackKey) return null;
  const merged = mergePrimaryAddress([], address);
  const newUser: RetailUser = {
    id: `ret-usr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    name: (identifier.name || "").trim() || (address.contactName || "").trim() || "Retail Customer",
    email: cleanEmail || fallbackKey,
    mobile: cleanMobile,
    addresses: merged,
    createdAt: now,
    updatedAt: now,
  };
  db.retailUsers.push(newUser);
  saveDb(db);
  return merged;
}

export function getUserAccounts(accountType?: "wholesale" | "retail"): UserAccount[] {
  const db = getDb();
  if (accountType === "retail") {
    return (db.retailUsers || []).map((u) => ({
      id: u.id,
      accountType: "retail",
      name: u.name,
      email: u.email,
      mobile: u.mobile || u.email,
      addresses: u.addresses || [],
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    }));
  }
  if (accountType === "wholesale") {
    return (db.wholesaleUsers || []).map((u) => ({
      id: u.id,
      accountType: "wholesale",
      name: u.name,
      companyName: u.businessName,
      email: u.email,
      mobile: u.mobile,
      gstin: u.gstin,
      addresses: u.addresses || [],
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    }));
  }
  return [
    ...(db.retailUsers || []).map((u) => ({
      id: u.id,
      accountType: "retail" as const,
      name: u.name,
      email: u.email,
      mobile: u.mobile || u.email,
      addresses: u.addresses || [],
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    })),
    ...(db.wholesaleUsers || []).map((u) => ({
      id: u.id,
      accountType: "wholesale" as const,
      name: u.name,
      companyName: u.businessName,
      email: u.email,
      mobile: u.mobile,
      gstin: u.gstin,
      addresses: u.addresses || [],
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
    })),
  ];
}

// ---------------- CARTS (DATABASE-BACKED) ----------------
export function getDbCart(
  accountType: "wholesale" | "retail",
  userKey: string
): OrderItem[] {
  const db = getDb();
  const key = (userKey || "guest").trim();
  const found = db.carts.find(
    (c) => c.accountType === accountType && c.userKey === key
  );
  return found ? found.items : [];
}

export function saveDbCart(
  accountType: "wholesale" | "retail",
  userKey: string,
  items: OrderItem[]
): DbCart {
  const db = getDb();
  const key = (userKey || "guest").trim();
  const now = new Date().toISOString();
  const index = db.carts.findIndex(
    (c) => c.accountType === accountType && c.userKey === key
  );

  if (index > -1) {
    db.carts[index].items = items;
    db.carts[index].updatedAt = now;
    saveDb(db);
    return db.carts[index];
  } else {
    const newCart: DbCart = {
      id: `cart-${accountType}-${Date.now()}`,
      accountType,
      userKey: key,
      items,
      updatedAt: now,
    };
    db.carts.push(newCart);
    saveDb(db);
    return newCart;
  }
}

export function clearDbCart(
  accountType: "wholesale" | "retail",
  userKey: string
): void {
  const db = getDb();
  const key = (userKey || "guest").trim();
  db.carts = db.carts.filter(
    (c) => !(c.accountType === accountType && c.userKey === key)
  );
  saveDb(db);
}

// ---------------- WISHLISTS (DATABASE-BACKED) ----------------
export function getDbWishlist(
  accountType: "wholesale" | "retail",
  userKey: string
): string[] {
  const db = getDb();
  const key = (userKey || "guest").trim();
  const found = db.wishlists.find(
    (w) => w.accountType === accountType && w.userKey === key
  );
  return found ? found.productIds : [];
}

export function saveDbWishlist(
  accountType: "wholesale" | "retail",
  userKey: string,
  productIds: string[]
): DbWishlist {
  const db = getDb();
  const key = (userKey || "guest").trim();
  const now = new Date().toISOString();
  const index = db.wishlists.findIndex(
    (w) => w.accountType === accountType && w.userKey === key
  );

  if (index > -1) {
    db.wishlists[index].productIds = productIds;
    db.wishlists[index].updatedAt = now;
    saveDb(db);
    return db.wishlists[index];
  } else {
    const newW: DbWishlist = {
      id: `wish-${accountType}-${Date.now()}`,
      accountType,
      userKey: key,
      productIds,
      updatedAt: now,
    };
    db.wishlists.push(newW);
    saveDb(db);
    return newW;
  }
}

// ---------------- WHOLESALE USERS (SEPARATE DATABASE TABLE) ----------------
export function getWholesaleUsers(
  status?: "pending" | "approved" | "rejected",
  mobile?: string
): WholesaleUser[] {
  const db = getDb();
  let list = db.wholesaleUsers || [];
  if (status) {
    list = list.filter((u) => u.status === status);
  }
  if (mobile) {
    const clean = mobile.replace(/\D/g, "");
    list = list.filter((u) => u.mobile.replace(/\D/g, "") === clean);
  }
  return list.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function getWholesaleUserByMobile(mobile: string): WholesaleUser | null {
  const list = getWholesaleUsers(undefined, mobile);
  return list.length > 0 ? list[0] : null;
}

export function getWholesaleUserByEmail(email: string): WholesaleUser | null {
  const db = getDb();
  const cleanEmail = (email || "").trim().toLowerCase();
  const found = (db.wholesaleUsers || []).find(
    (u) => (u.email || "").trim().toLowerCase() === cleanEmail
  );
  return found || null;
}

export function createWholesaleUser(data: {
  name: string;
  businessName: string;
  email: string;
  mobile: string;
  gstin?: string;
  instagramId?: string;
}): WholesaleUser {
  const db = getDb();
  db.wholesaleUsers = db.wholesaleUsers || [];
  const cleanMobile = data.mobile.replace(/\D/g, "");
  const cleanEmail = (data.email || "").trim().toLowerCase();
  const now = new Date().toISOString();

  // If already exists with this mobile, update existing record
  const existingIndex = db.wholesaleUsers.findIndex(
    (u) => u.mobile.replace(/\D/g, "") === cleanMobile
  );

  if (existingIndex > -1) {
    const existing = db.wholesaleUsers[existingIndex];
    const updated: WholesaleUser = {
      ...existing,
      name: data.name.trim() || existing.name,
      businessName: data.businessName.trim() || existing.businessName,
      email: cleanEmail || existing.email,
      gstin: data.gstin?.trim() || existing.gstin || "",
      instagramId: data.instagramId?.trim() || existing.instagramId || "",
      status: existing.status === "approved" ? "approved" : "pending",
      updatedAt: now,
    };
    db.wholesaleUsers[existingIndex] = updated;
    db.wholesaleApplications = db.wholesaleUsers.map((w) => ({
      id: w.id,
      name: w.name,
      businessName: w.businessName,
      email: w.email,
      instagramId: w.instagramId,
      mobile: w.mobile,
      status: w.status,
      rejectionReason: w.rejectionReason,
      createdAt: w.createdAt,
      updatedAt: w.updatedAt,
    }));
    saveDb(db);
    return updated;
  }

  const newUser: WholesaleUser = {
    id: `ws-usr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    name: data.name.trim(),
    businessName: data.businessName.trim(),
    email: cleanEmail,
    mobile: cleanMobile,
    gstin: data.gstin?.trim() || "",
    instagramId: data.instagramId?.trim() || "",
    status: "pending",
    addresses: [],
    createdAt: now,
    updatedAt: now,
  };

  db.wholesaleUsers.push(newUser);
  db.wholesaleApplications = db.wholesaleUsers.map((w) => ({
    id: w.id,
    name: w.name,
    businessName: w.businessName,
    email: w.email,
    instagramId: w.instagramId,
    mobile: w.mobile,
    status: w.status,
    rejectionReason: w.rejectionReason,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
  }));
  saveDb(db);
  return newUser;
}

export function updateWholesaleUserStatus(
  id: string,
  status: "pending" | "approved" | "rejected",
  reason?: string
): WholesaleUser | null {
  const db = getDb();
  db.wholesaleUsers = db.wholesaleUsers || [];
  const index = db.wholesaleUsers.findIndex((u) => u.id === id);
  if (index === -1) return null;

  const now = new Date().toISOString();
  db.wholesaleUsers[index].status = status;
  if (reason !== undefined) {
    db.wholesaleUsers[index].rejectionReason = reason;
  }
  db.wholesaleUsers[index].updatedAt = now;

  db.wholesaleApplications = db.wholesaleUsers.map((w) => ({
    id: w.id,
    name: w.name,
    businessName: w.businessName,
    email: w.email,
    instagramId: w.instagramId,
    mobile: w.mobile,
    status: w.status,
    rejectionReason: w.rejectionReason,
    createdAt: w.createdAt,
    updatedAt: w.updatedAt,
  }));
  saveDb(db);
  return db.wholesaleUsers[index];
}

export function updateWholesaleUser(
  id: string,
  updates: Partial<WholesaleUser>
): WholesaleUser | null {
  const db = getDb();
  db.wholesaleUsers = db.wholesaleUsers || [];
  const index = db.wholesaleUsers.findIndex((u) => u.id === id);
  if (index === -1) return null;

  const now = new Date().toISOString();
  db.wholesaleUsers[index] = {
    ...db.wholesaleUsers[index],
    ...updates,
    updatedAt: now,
  };
  saveDb(db);
  return db.wholesaleUsers[index];
}

export function deleteWholesaleUser(id: string): boolean {
  const db = getDb();
  db.wholesaleUsers = db.wholesaleUsers || [];
  const beforeLen = db.wholesaleUsers.length;
  db.wholesaleUsers = db.wholesaleUsers.filter((u) => u.id !== id);
  if (db.wholesaleUsers.length !== beforeLen) {
    db.wholesaleApplications = (db.wholesaleApplications || []).filter((a) => a.id !== id);
    saveDb(db);
    return true;
  }
  return false;
}

// ---------------- BACKWARD COMPATIBILITY ALIASES ----------------
export function getWholesaleApplications(
  status?: "pending" | "approved" | "rejected",
  mobile?: string
): WholesaleApplication[] {
  return getWholesaleUsers(status, mobile) as unknown as WholesaleApplication[];
}

export function getWholesaleApplicationByMobile(
  mobile: string
): WholesaleApplication | null {
  return getWholesaleUserByMobile(mobile) as unknown as WholesaleApplication | null;
}

export function createWholesaleApplication(data: {
  name: string;
  businessName: string;
  email: string;
  instagramId?: string;
  mobile: string;
  gstin?: string;
}): WholesaleApplication {
  return createWholesaleUser(data) as unknown as WholesaleApplication;
}

export function updateWholesaleApplicationStatus(
  id: string,
  status: "pending" | "approved" | "rejected",
  reason?: string
): WholesaleApplication | null {
  return updateWholesaleUserStatus(id, status, reason) as unknown as WholesaleApplication | null;
}

export function deleteWholesaleApplication(id: string): boolean {
  return deleteWholesaleUser(id);
}

// ---------------- STORE SETTINGS ----------------
export function getSettings(): StoreSettings {
  const db = getDb();
  if (!db.settings) {
    db.settings = { ...defaultSettings };
    saveDb(db);
  }
  return { ...defaultSettings, ...db.settings };
}

export function updateSettings(updates: Partial<StoreSettings>): StoreSettings {
  const db = getDb();
  const current = db.settings ? { ...defaultSettings, ...db.settings } : { ...defaultSettings };
  const updated: StoreSettings = {
    ...current,
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  db.settings = updated;
  saveDb(db);
  return updated;
}

export function getAdminPassword(): string {
  const settings = getSettings();
  return settings.adminPassword || process.env.ADMIN_PASSWORD || "admin@fab2026";
}

export function setAdminPassword(newPassword: string): void {
  updateSettings({ adminPassword: newPassword.trim() });
}

