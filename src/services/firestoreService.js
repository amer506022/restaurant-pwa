// src/services/firestoreService.js
import {
  doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  addDoc, onSnapshot, query, where, orderBy, serverTimestamp,
  increment, limit, writeBatch
} from 'firebase/firestore';
import { db } from './firebase';

// ─── RESTAURANT ──────────────────────────────────────────────
export const getRestaurantInfo = (restaurantId, callback) => {
  const ref = doc(db, 'restaurants', restaurantId);
  return onSnapshot(ref, (snap) => {
    callback(snap.exists() ? { id: snap.id, ...snap.data() } : null);
  });
};

export const updateRestaurantStatus = async (restaurantId, status) => {
  await updateDoc(doc(db, 'restaurants', restaurantId), { status, updatedAt: serverTimestamp() });
};

// ─── CATEGORIES ──────────────────────────────────────────────
export const getCategories = (restaurantId, callback) => {
  const q = query(
    collection(db, 'restaurants', restaurantId, 'categories'),
    orderBy('order', 'asc')
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
};

// ─── PRODUCTS ────────────────────────────────────────────────
export const getProducts = (restaurantId, callback) => {
  const q = query(
    collection(db, 'restaurants', restaurantId, 'products'),
    orderBy('order', 'asc')
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
};

export const getProductsByCategory = (restaurantId, categoryId, callback) => {
  const q = query(
    collection(db, 'restaurants', restaurantId, 'products'),
    where('categoryId', '==', categoryId),
    orderBy('order', 'asc')
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
};

export const addProduct = async (restaurantId, productData) => {
  return await addDoc(
    collection(db, 'restaurants', restaurantId, 'products'),
    { ...productData, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
  );
};

export const updateProduct = async (restaurantId, productId, data) => {
  await updateDoc(
    doc(db, 'restaurants', restaurantId, 'products', productId),
    { ...data, updatedAt: serverTimestamp() }
  );
};

export const deleteProduct = async (restaurantId, productId) => {
  await deleteDoc(doc(db, 'restaurants', restaurantId, 'products', productId));
};

// ─── ORDERS ──────────────────────────────────────────────────
export const createOrder = async (restaurantId, orderData) => {
  const orderRef = await addDoc(
    collection(db, 'restaurants', restaurantId, 'orders'),
    {
      ...orderData,
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
  );
  // update order with its own ID as orderNumber
  const orderNumber = orderRef.id.slice(-6).toUpperCase();
  await updateDoc(orderRef, { orderNumber, orderId: orderRef.id });
  return { id: orderRef.id, orderNumber };
};

export const getLiveOrders = (restaurantId, callback) => {
  const q = query(
    collection(db, 'restaurants', restaurantId, 'orders'),
    where('status', 'in', ['new', 'inPrep']),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
};

export const getFinishedOrders = (restaurantId, callback) => {
  const q = query(
    collection(db, 'restaurants', restaurantId, 'orders'),
    where('status', '==', 'done'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
};

export const getTrashOrders = (restaurantId, callback) => {
  const q = query(
    collection(db, 'restaurants', restaurantId, 'orders'),
    where('status', '==', 'trash'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
};

export const updateOrderStatus = async (restaurantId, orderId, status) => {
  await updateDoc(
    doc(db, 'restaurants', restaurantId, 'orders', orderId),
    { status, updatedAt: serverTimestamp() }
  );
};

export const updateOrder = async (restaurantId, orderId, data) => {
  await updateDoc(
    doc(db, 'restaurants', restaurantId, 'orders', orderId),
    { ...data, updatedAt: serverTimestamp() }
  );
};

// ─── DELIVERY PRICING ────────────────────────────────────────
export const getDeliveryPricing = async (restaurantId) => {
  const snap = await getDoc(doc(db, 'restaurants', restaurantId, 'settings', 'delivery'));
  return snap.exists() ? snap.data() : { cities: {} };
};

export const getDeliveryPricingLive = (restaurantId, callback) => {
  return onSnapshot(
    doc(db, 'restaurants', restaurantId, 'settings', 'delivery'),
    (snap) => callback(snap.exists() ? snap.data() : { cities: {} })
  );
};

// ─── COUPONS ────────────────────────────────────────────────
export const validateCoupon = async (restaurantId, code) => {
  const q = query(
    collection(db, 'restaurants', restaurantId, 'coupons'),
    where('code', '==', code.toUpperCase()),
    where('active', '==', true)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const coupon = { id: snap.docs[0].id, ...snap.docs[0].data() };
  if (coupon.expiresAt && coupon.expiresAt.toDate() < new Date()) return null;
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return null;
  return coupon;
};

export const incrementCouponUsage = async (restaurantId, couponId) => {
  await updateDoc(
    doc(db, 'restaurants', restaurantId, 'coupons', couponId),
    { usedCount: increment(1) }
  );
};

// ─── CUSTOMER DATA ───────────────────────────────────────────
export const saveCustomerData = async (restaurantId, phone, data) => {
  await setDoc(
    doc(db, 'restaurants', restaurantId, 'customers', phone),
    { ...data, updatedAt: serverTimestamp() },
    { merge: true }
  );
};

export const getCustomerData = async (restaurantId, phone) => {
  const snap = await getDoc(doc(db, 'restaurants', restaurantId, 'customers', phone));
  return snap.exists() ? snap.data() : null;
};

// ─── OTP ─────────────────────────────────────────────────────
export const saveOTP = async (phone, otp) => {
  await setDoc(doc(db, 'otps', phone), {
    otp,
    createdAt: serverTimestamp(),
    expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 min
    verified: false,
  });
};

export const verifyOTP = async (phone, otp) => {
  const snap = await getDoc(doc(db, 'otps', phone));
  if (!snap.exists()) return false;
  const data = snap.data();
  if (data.otp !== otp) return false;
  if (data.expiresAt.toDate() < new Date()) return false;
  await updateDoc(doc(db, 'otps', phone), { verified: true });
  return true;
};

// ─── ANTI-SPAM ────────────────────────────────────────────────
export const checkAntiSpam = async (restaurantId, phone) => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const q = query(
    collection(db, 'restaurants', restaurantId, 'orders'),
    where('customerPhone', '==', phone),
    where('createdAt', '>', oneHourAgo)
  );
  const snap = await getDocs(q);
  return snap.size;
};

// ─── SETTINGS ────────────────────────────────────────────────
export const getRestaurantSettings = (restaurantId, callback) => {
  return onSnapshot(
    doc(db, 'restaurants', restaurantId, 'settings', 'general'),
    (snap) => callback(snap.exists() ? snap.data() : {})
  );
};

export const updateRestaurantSettings = async (restaurantId, settings) => {
  await setDoc(
    doc(db, 'restaurants', restaurantId, 'settings', 'general'),
    { ...settings, updatedAt: serverTimestamp() },
    { merge: true }
  );
};
