import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  MONTHLY_SUBSCRIPTION_YER,
  OperationType,
  PLATFORM_OWNER_RECIPIENT_ID,
  TRIAL_DURATION_DAYS,
} from '@/src/lib/firebase';
import { generateOrderNumber } from '@/src/lib/formatters';
import type {
  AccountStatus,
  AuditLogRecord,
  CartItemRecord,
  FavoriteItemRecord,
  NotificationRecord,
  OrderRecord,
  OrderStatus,
  PaymentMethodRecord,
  PaymentRecord,
  PlatformSettingsRecord,
  ProductAvailability,
  ProductImageRecord,
  ProductRecord,
  StoreRecord,
  SubscriptionRecord,
  UserProfile,
  UserRole,
} from '@/src/types/marketplace';

/* =========================================================================
   Notifications Helper
   ========================================================================= */
export async function createNotification(input: {
  recipientId: string;
  recipientRole: UserRole;
  type: string;
  title: string;
  body: string;
  targetView?: string;
  relatedId?: string;
}): Promise<void> {
  const path = 'notifications';
  try {
    await addDoc(collection(db, path), {
      recipientId: input.recipientId,
      recipientRole: input.recipientRole,
      type: input.type.slice(0, 64),
      title: input.title.slice(0, 140),
      body: input.body.slice(0, 400),
      targetView: (input.targetView ?? '').slice(0, 64),
      relatedId: (input.relatedId ?? '').slice(0, 128),
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getUserNotifications(
  uid: string,
  isOwner: boolean
): Promise<NotificationRecord[]> {
  const path = 'notifications';
  try {
    const q = isOwner
      ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(80))
      : query(
          collection(db, path),
          where('recipientId', '==', uid),
          limit(60)
        );
    const snap = await getDocs(q);
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<NotificationRecord, 'id'>) })
    );
    return rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const batch = writeBatch(db);
    ids.forEach((id) => {
      batch.update(doc(db, 'notifications', id), { isRead: true });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function deleteNotificationItem(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await deleteDoc(doc(db, 'notifications', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* =========================================================================
   Public Storefront Queries (Stores, Products, Gallery Images)
   ========================================================================= */
export async function getPublishedStores(): Promise<StoreRecord[]> {
  const path = 'stores';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(60)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<StoreRecord, 'id'>) })
    );
    return rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getStoreById(storeId: string): Promise<StoreRecord | null> {
  const path = `stores/${storeId}`;
  try {
    const snap = await getDoc(doc(db, 'stores', storeId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<StoreRecord, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getMerchantStore(ownerId: string): Promise<StoreRecord | null> {
  const path = 'stores';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as Omit<StoreRecord, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getPublishedProducts(): Promise<ProductRecord[]> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(80)
    );
    const snap = await getDocs(q);
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })
    );
    return rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getStoreProducts(
  storeId: string,
  includeUnpublished = false
): Promise<ProductRecord[]> {
  const path = 'products';
  try {
    const q = includeUnpublished
      ? query(collection(db, path), where('storeId', '==', storeId), limit(100))
      : query(
          collection(db, path),
          where('storeId', '==', storeId),
          where('isPublished', '==', true),
          limit(100)
        );
    const snap = await getDocs(q);
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })
    );
    return rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getMerchantProducts(ownerId: string): Promise<ProductRecord[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(150));
    const snap = await getDocs(q);
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })
    );
    return rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getProductById(productId: string): Promise<ProductRecord | null> {
  const path = `products/${productId}`;
  try {
    const snap = await getDoc(doc(db, 'products', productId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<ProductRecord, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getProductImages(productId: string): Promise<ProductImageRecord[]> {
  const path = `products/${productId}/images`;
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<ProductImageRecord, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/* =========================================================================
   Buyer Actions: Cart, Favorites & Multi-Store Orders
   ========================================================================= */
export async function addItemToCart(
  uid: string,
  product: ProductRecord,
  quantity = 1
): Promise<void> {
  const path = `users/${uid}/cart/${product.id}`;
  try {
    const ref = doc(db, 'users', uid, 'cart', product.id);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const currentQty = (existingSnap.data() as CartItemRecord).quantity ?? 1;
      const nextQty = Math.min(999, currentQty + quantity);
      await updateDoc(ref, {
        quantity: nextQty,
        price: product.price,
        productName: product.name,
        imageUrl: product.primaryImageUrl || '',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        productId: product.id,
        storeId: product.storeId,
        storeName: product.storeName,
        productName: product.name,
        price: product.price,
        imageUrl: product.primaryImageUrl || '',
        quantity: Math.min(999, Math.max(1, quantity)),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCartItemQty(
  uid: string,
  productId: string,
  quantity: number
): Promise<void> {
  const path = `users/${uid}/cart/${productId}`;
  try {
    if (quantity <= 0) {
      await deleteDoc(doc(db, 'users', uid, 'cart', productId));
      return;
    }
    await updateDoc(doc(db, 'users', uid, 'cart', productId), {
      quantity: Math.min(999, Math.max(1, Math.round(quantity))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeCartItem(uid: string, productId: string): Promise<void> {
  const path = `users/${uid}/cart/${productId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cart', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleFavoriteProduct(
  uid: string,
  product: ProductRecord,
  isCurrentlyFavorite: boolean
): Promise<boolean> {
  const path = `users/${uid}/favorites/${product.id}`;
  try {
    const ref = doc(db, 'users', uid, 'favorites', product.id);
    if (isCurrentlyFavorite) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      userId: uid,
      productId: product.id,
      storeId: product.storeId,
      productName: product.name,
      price: product.price,
      imageUrl: product.primaryImageUrl || '',
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserFavorites(uid: string): Promise<FavoriteItemRecord[]> {
  const path = `users/${uid}/favorites`;
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<FavoriteItemRecord, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Splits a multi-store cart cleanly into separate store-isolated orders
 * so each merchant strictly owns and manages only their store's orders.
 */
export async function placeMultiStoreOrders(input: {
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  buyerAddress: string;
  contactMethod: string;
  notes: string;
  cartItems: CartItemRecord[];
}): Promise<OrderRecord[]> {
  if (input.cartItems.length === 0) {
    throw new Error('EMPTY_CART');
  }

  const grouped = new Map<string, CartItemRecord[]>();
  for (const item of input.cartItems) {
    const list = grouped.get(item.storeId) ?? [];
    list.push(item);
    grouped.set(item.storeId, list);
  }

  const createdOrders: OrderRecord[] = [];

  for (const [storeId, items] of grouped.entries()) {
    const store = await getStoreById(storeId);
    if (!store) {
      throw new Error(`STORE_NOT_FOUND:${storeId}`);
    }

    // Re-verify live product availability & prices from database
    const verifiedItems = [];
    let totalAmount = 0;
    for (const item of items) {
      const prod = await getProductById(item.productId);
      if (!prod || !prod.isPublished || prod.availability !== 'in_stock') {
        throw new Error(`UNAVAILABLE_PRODUCT:${item.productName}`);
      }
      verifiedItems.push({
        productId: prod.id,
        productName: prod.name,
        price: prod.price,
        quantity: item.quantity,
        imageUrl: prod.primaryImageUrl || '',
      });
      totalAmount += prod.price * item.quantity;
    }

    const orderNumber = generateOrderNumber();
    const orderPayload = {
      orderNumber,
      buyerId: input.buyerId,
      buyerName: input.buyerName.trim().slice(0, 100),
      buyerPhone: input.buyerPhone.trim().slice(0, 32),
      buyerAddress: input.buyerAddress.trim().slice(0, 300),
      contactMethod: input.contactMethod.trim().slice(0, 64),
      storeId: store.id,
      merchantId: store.ownerId,
      storeName: store.name,
      items: verifiedItems,
      totalAmount,
      currency: 'YER' as const,
      status: 'pending' as OrderStatus,
      notes: input.notes.trim().slice(0, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      const ref = await addDoc(collection(db, 'orders'), orderPayload);
      createdOrders.push({
        id: ref.id,
        ...orderPayload,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      await createNotification({
        recipientId: store.ownerId,
        recipientRole: 'merchant',
        type: 'new_order',
        title: `طلب جديد #${orderNumber}`,
        body: `تم استلام طلب جديد من ${input.buyerName} بقيمة ${totalAmount.toLocaleString()} ر.ي`,
        targetView: 'merchant:orders',
        relatedId: ref.id,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'orders');
    }
  }

  // Clear buyer cart cleanly in one batch after all orders persisted
  try {
    const batch = writeBatch(db);
    for (const item of input.cartItems) {
      batch.delete(doc(db, 'users', input.buyerId, 'cart', item.id));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${input.buyerId}/cart`);
  }

  return createdOrders;
}

export async function getBuyerOrders(buyerId: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('buyerId', '==', buyerId), limit(60));
    const snap = await getDocs(q);
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })
    );
    return rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelBuyerOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/* =========================================================================
   Merchant Actions: Store, Products, Unlimited Images, Orders, Payments
   ========================================================================= */
export async function createMerchantStore(input: {
  ownerId: string;
  merchantName: string;
  name: string;
  description: string;
  category: string;
  logoUrl?: string;
  city?: string;
  publicContactPhone?: string;
  publicContactWhatsapp?: string;
  deliveryInfo?: string;
}): Promise<{ storeId: string; subscriptionId: string }> {
  const startDate = new Date();
  const endDate = new Date(startDate.getTime() + TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000);
  const startTs = Timestamp.fromDate(startDate);
  const endTs = Timestamp.fromDate(endDate);

  try {
    const storeRef = doc(collection(db, 'stores'));
    const subRef = doc(collection(db, 'subscriptions'));

    const batch = writeBatch(db);
    batch.set(storeRef, {
      ownerId: input.ownerId,
      name: input.name.trim().slice(0, 100),
      description: input.description.trim().slice(0, 800),
      category: input.category,
      logoUrl: input.logoUrl ?? '',
      city: (input.city ?? '').trim().slice(0, 80),
      publicContactPhone: (input.publicContactPhone ?? '').trim().slice(0, 32),
      publicContactWhatsapp: (input.publicContactWhatsapp ?? '').trim().slice(0, 32),
      deliveryInfo: (input.deliveryInfo ?? '').trim().slice(0, 300),
      isPublished: true,
      subscriptionStatus: 'trial',
      subscriptionStartAt: startTs,
      subscriptionEndAt: endTs,
      productCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(subRef, {
      storeId: storeRef.id,
      merchantId: input.ownerId,
      storeName: input.name.trim().slice(0, 100),
      planType: 'trial_2m',
      monthlyPriceYer: MONTHLY_SUBSCRIPTION_YER,
      status: 'trial',
      startAt: startTs,
      endAt: endTs,
      renewalCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    // Notify merchant & platform owner
    await createNotification({
      recipientId: input.ownerId,
      recipientRole: 'merchant',
      type: 'subscription_started',
      title: 'بدأت فترتك المجانية لمدة شهرين',
      body: `تم إنشاء متجر «${input.name}» بنجاح مع اشتراك تجريبي مجاني لمدة 60 يوماً.`,
      targetView: 'merchant:subscription',
      relatedId: subRef.id,
    });
    await createNotification({
      recipientId: PLATFORM_OWNER_RECIPIENT_ID,
      recipientRole: 'owner',
      type: 'new_store',
      title: `متجر جديد: ${input.name}`,
      body: `قام التاجر ${input.merchantName} بإنشاء متجر جديد وبدأ الفترة المجانية.`,
      targetView: 'owner:stores',
      relatedId: storeRef.id,
    });

    return { storeId: storeRef.id, subscriptionId: subRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'stores');
  }
}

export async function updateMerchantStore(
  storeId: string,
  updates: {
    name: string;
    description: string;
    category: string;
    logoUrl?: string;
    city?: string;
    publicContactPhone?: string;
    publicContactWhatsapp?: string;
    deliveryInfo?: string;
    isPublished?: boolean;
  }
): Promise<void> {
  const path = `stores/${storeId}`;
  try {
    await updateDoc(doc(db, 'stores', storeId), {
      name: updates.name.trim().slice(0, 100),
      description: updates.description.trim().slice(0, 800),
      category: updates.category,
      logoUrl: updates.logoUrl ?? '',
      city: (updates.city ?? '').trim().slice(0, 80),
      publicContactPhone: (updates.publicContactPhone ?? '').trim().slice(0, 32),
      publicContactWhatsapp: (updates.publicContactWhatsapp ?? '').trim().slice(0, 32),
      deliveryInfo: (updates.deliveryInfo ?? '').trim().slice(0, 300),
      ...(typeof updates.isPublished === 'boolean' ? { isPublished: updates.isPublished } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface DraftProductImage {
  id?: string;
  imageData: string;
  isPrimary: boolean;
  isNew?: boolean;
}

export async function saveProductWithImages(input: {
  existingProductId?: string;
  store: StoreRecord;
  ownerId: string;
  name: string;
  description: string;
  price: number;
  category: string;
  availability: ProductAvailability;
  isPublished: boolean;
  images: DraftProductImage[];
  removedImageIds?: string[];
  onProgress?: (percent: number) => void;
}): Promise<string> {
  const onProgress = input.onProgress ?? (() => {});
  const primaryImage =
    input.images.find((i) => i.isPrimary) ?? input.images[0] ?? null;
  const primaryUrl = primaryImage?.imageData ?? '';

  try {
    let productId = input.existingProductId;
    onProgress(15);

    if (!productId) {
      const ref = await addDoc(collection(db, 'products'), {
        storeId: input.store.id,
        ownerId: input.ownerId,
        storeName: input.store.name,
        name: input.name.trim().slice(0, 140),
        description: input.description.trim().slice(0, 2000),
        price: Number(input.price),
        currency: 'YER',
        category: input.category,
        availability: input.availability,
        isPublished: input.isPublished,
        primaryImageUrl: primaryUrl,
        imageCount: input.images.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      productId = ref.id;
      await updateDoc(doc(db, 'stores', input.store.id), {
        productCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'products', productId), {
        storeName: input.store.name,
        name: input.name.trim().slice(0, 140),
        description: input.description.trim().slice(0, 2000),
        price: Number(input.price),
        category: input.category,
        availability: input.availability,
        isPublished: input.isPublished,
        primaryImageUrl: primaryUrl,
        imageCount: input.images.length,
        updatedAt: serverTimestamp(),
      });
    }

    onProgress(35);

    // Delete removed images
    if (input.removedImageIds && input.removedImageIds.length > 0) {
      for (const imgId of input.removedImageIds) {
        await deleteDoc(doc(db, 'products', productId, 'images', imgId));
      }
    }

    // Upload new images & update primary flags sequentially with live progress
    const total = Math.max(1, input.images.length);
    for (let idx = 0; idx < input.images.length; idx++) {
      const img = input.images[idx];
      if (img.isNew || !img.id) {
        await addDoc(collection(db, 'products', productId, 'images'), {
          productId,
          storeId: input.store.id,
          ownerId: input.ownerId,
          imageData: img.imageData,
          isPrimary: img.isPrimary,
          sortOrder: idx,
          createdAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'products', productId, 'images', img.id), {
          isPrimary: img.isPrimary,
          sortOrder: idx,
        });
      }
      onProgress(35 + Math.round(((idx + 1) / total) * 65));
    }

    onProgress(100);
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function updateProductQuickFlags(
  productId: string,
  updates: { isPublished?: boolean; availability?: ProductAvailability }
): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductWithImages(
  product: ProductRecord
): Promise<void> {
  const path = `products/${product.id}`;
  try {
    const imgs = await getProductImages(product.id);
    const batch = writeBatch(db);
    for (const img of imgs) {
      batch.delete(doc(db, 'products', product.id, 'images', img.id));
    }
    batch.delete(doc(db, 'products', product.id));
    await batch.commit();

    await updateDoc(doc(db, 'stores', product.storeId), {
      productCount: increment(-1),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function getMerchantOrders(merchantId: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('merchantId', '==', merchantId), limit(100));
    const snap = await getDocs(q);
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) })
    );
    return rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateMerchantOrderStatus(
  order: OrderRecord,
  status: OrderStatus,
  rejectionReason?: string
): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    const payload: Record<string, unknown> = {
      status,
      updatedAt: serverTimestamp(),
    };
    if (rejectionReason !== undefined) {
      payload.rejectionReason = rejectionReason.trim().slice(0, 400);
    }
    await updateDoc(doc(db, 'orders', order.id), payload);
    await createNotification({
      recipientId: order.buyerId,
      recipientRole: 'buyer',
      type: 'order_status',
      title: `تحديث حالة الطلب #${order.orderNumber}`,
      body: `أصبحت حالة طلبك من متجر ${order.storeName}: ${status}`,
      targetView: 'orders',
      relatedId: order.id,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getMerchantSubscription(
  merchantId: string
): Promise<SubscriptionRecord | null> {
  const path = 'subscriptions';
  try {
    const q = query(collection(db, path), where('merchantId', '==', merchantId), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as Omit<SubscriptionRecord, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getMerchantPayments(merchantId: string): Promise<PaymentRecord[]> {
  const path = 'payments';
  try {
    const q = query(collection(db, path), where('merchantId', '==', merchantId), limit(60));
    const snap = await getDocs(q);
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) })
    );
    return rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getActivePaymentMethods(): Promise<PaymentMethodRecord[]> {
  const path = 'paymentMethods';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<PaymentMethodRecord, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitPaymentProof(input: {
  subscription: SubscriptionRecord;
  merchantName: string;
  method: PaymentMethodRecord;
  referenceNumber: string;
  proofImageData: string;
  notes?: string;
}): Promise<string> {
  const path = 'payments';
  try {
    const ref = await addDoc(collection(db, path), {
      subscriptionId: input.subscription.id,
      storeId: input.subscription.storeId,
      storeName: input.subscription.storeName,
      merchantId: input.subscription.merchantId,
      merchantName: input.merchantName,
      methodId: input.method.id,
      methodName: input.method.name,
      amountYer: MONTHLY_SUBSCRIPTION_YER,
      referenceNumber: input.referenceNumber.trim().slice(0, 100),
      proofImageData: input.proofImageData,
      notes: (input.notes ?? '').trim().slice(0, 400),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      recipientId: PLATFORM_OWNER_RECIPIENT_ID,
      recipientRole: 'owner',
      type: 'payment_submitted',
      title: `إثبات دفع جديد من ${input.subscription.storeName}`,
      body: `تحويل بقيمة 15,000 ر.ي عبر ${input.method.name} (مرجع: ${input.referenceNumber}).`,
      targetView: 'owner:payments',
      relatedId: ref.id,
    });

    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/* =========================================================================
   Platform Owner (Admin) Actions — Atomic writeBatch + Immutable auditLogs
   ========================================================================= */
interface AuditEntryInput {
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  previousValue?: string;
  newValue?: string;
  reason?: string;
}

function addAuditLogToBatch(
  batch: ReturnType<typeof writeBatch>,
  input: AuditEntryInput
): void {
  const logRef = doc(collection(db, 'auditLogs'));
  const payload: Record<string, unknown> = {
    actorId: input.actorId,
    actorEmail: input.actorEmail.slice(0, 160),
    action: input.action.slice(0, 100),
    targetType: input.targetType.slice(0, 64),
    targetId: input.targetId.slice(0, 128),
    details: input.details.slice(0, 500),
    createdAt: serverTimestamp(),
  };
  if (input.previousValue !== undefined && input.previousValue !== '') {
    payload.previousValue = input.previousValue.slice(0, 400);
  }
  if (input.newValue !== undefined && input.newValue !== '') {
    payload.newValue = input.newValue.slice(0, 400);
  }
  if (input.reason !== undefined && input.reason.trim() !== '') {
    payload.reason = input.reason.trim().slice(0, 400);
  }
  batch.set(logRef, payload);
}

export async function logAuditAction(input: AuditEntryInput): Promise<void> {
  const path = 'auditLogs';
  try {
    const batch = writeBatch(db);
    addAuditLogToBatch(batch, input);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getAllUsersForOwner(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function setUserAccountStatus(
  actor: UserProfile,
  targetUid: string,
  targetEmail: string,
  previousStatus: AccountStatus,
  status: AccountStatus,
  reason?: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', targetUid), {
      status,
      updatedAt: serverTimestamp(),
    });
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: status === 'suspended' ? 'SUSPEND_ACCOUNT' : 'REACTIVATE_ACCOUNT',
      targetType: 'user',
      targetId: targetUid,
      details: `${status === 'suspended' ? 'تعليق' : 'إعادة تفعيل'} الحساب ${targetEmail}`,
      previousValue: `status=${previousStatus}`,
      newValue: `status=${status}`,
      reason,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function getAllStoresForOwner(): Promise<StoreRecord[]> {
  try {
    const q = query(collection(db, 'stores'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<StoreRecord, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'stores');
  }
}

export async function toggleStorePublishByOwner(
  actor: UserProfile,
  store: StoreRecord,
  nextPublished: boolean,
  reason?: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'stores', store.id), {
      isPublished: nextPublished,
      updatedAt: serverTimestamp(),
    });
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: nextPublished ? 'PUBLISH_STORE' : 'HIDE_STORE',
      targetType: 'store',
      targetId: store.id,
      details: `${nextPublished ? 'نشر' : 'إخفاء'} المتجر «${store.name}»`,
      previousValue: `isPublished=${store.isPublished}`,
      newValue: `isPublished=${nextPublished}`,
      reason,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${store.id}`);
  }
}

export async function deleteStoreByOwner(
  actor: UserProfile,
  store: StoreRecord,
  reason?: string
): Promise<void> {
  try {
    // Unpublish any remaining products belonging to this store so no orphans stay visible
    const prodSnap = await getDocs(
      query(collection(db, 'products'), where('storeId', '==', store.id), limit(400))
    );
    const batch = writeBatch(db);
    prodSnap.docs.forEach((d) => {
      batch.update(doc(db, 'products', d.id), {
        isPublished: false,
        updatedAt: serverTimestamp(),
      });
    });
    batch.delete(doc(db, 'stores', store.id));
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: 'DELETE_STORE',
      targetType: 'store',
      targetId: store.id,
      details: `حذف المتجر «${store.name}» وإخفاء منتجاته المرتبطة (${prodSnap.size})`,
      previousValue: `name=${store.name}, status=${store.subscriptionStatus}, products=${prodSnap.size}`,
      newValue: 'deleted',
      reason,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stores/${store.id}`);
  }
}

export async function getAllProductsForOwner(): Promise<ProductRecord[]> {
  try {
    const q = query(collection(db, 'products'), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<ProductRecord, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function toggleProductPublishByOwner(
  actor: UserProfile,
  product: ProductRecord,
  nextPublished: boolean,
  reason?: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'products', product.id), {
      isPublished: nextPublished,
      updatedAt: serverTimestamp(),
    });
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: nextPublished ? 'PUBLISH_PRODUCT' : 'HIDE_PRODUCT',
      targetType: 'product',
      targetId: product.id,
      details: `${nextPublished ? 'نشر' : 'إخفاء'} المنتج «${product.name}» (${product.storeName})`,
      previousValue: `isPublished=${product.isPublished}`,
      newValue: `isPublished=${nextPublished}`,
      reason,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
  }
}

export async function deleteProductByOwner(
  actor: UserProfile,
  product: ProductRecord,
  reason?: string
): Promise<void> {
  try {
    const imgs = await getProductImages(product.id);
    const storeRef = doc(db, 'stores', product.storeId);
    const storeSnap = await getDoc(storeRef);

    // Keep Firestore batch under the 500-op ceiling by removing overflow images first if huge
    const overflow = imgs.length > 450 ? imgs.slice(450) : [];
    const batchImgs = imgs.length > 450 ? imgs.slice(0, 450) : imgs;
    for (let i = 0; i < overflow.length; i += 450) {
      const chunkBatch = writeBatch(db);
      overflow.slice(i, i + 450).forEach((img) => {
        chunkBatch.delete(doc(db, 'products', product.id, 'images', img.id));
      });
      await chunkBatch.commit();
    }

    const batch = writeBatch(db);
    for (const img of batchImgs) {
      batch.delete(doc(db, 'products', product.id, 'images', img.id));
    }
    batch.delete(doc(db, 'products', product.id));
    if (storeSnap.exists()) {
      const currentCount = (storeSnap.data() as StoreRecord).productCount ?? 0;
      batch.update(storeRef, {
        productCount: Math.max(0, currentCount - 1),
        updatedAt: serverTimestamp(),
      });
    }
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: 'DELETE_PRODUCT',
      targetType: 'product',
      targetId: product.id,
      details: `حذف المنتج «${product.name}» من متجر ${product.storeName}`,
      previousValue: `name=${product.name}, price=${product.price}, images=${imgs.length}`,
      newValue: 'deleted',
      reason,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${product.id}`);
  }
}

export async function getAllSubscriptionsForOwner(): Promise<SubscriptionRecord[]> {
  try {
    const q = query(collection(db, 'subscriptions'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<SubscriptionRecord, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'subscriptions');
  }
}

export async function updateSubscriptionByOwner(
  actor: UserProfile,
  sub: SubscriptionRecord,
  options: {
    status: SubscriptionRecord['status'];
    addDays?: number;
    reason?: string;
  }
): Promise<void> {
  try {
    const nowMs = Date.now();
    const existingEndMs = sub.endAt?.toMillis?.() ?? nowMs;
    const addDays = options.addDays ?? 0;
    const nextEndTs =
      addDays > 0
        ? Timestamp.fromMillis(Math.max(nowMs, existingEndMs) + addDays * 24 * 60 * 60 * 1000)
        : sub.endAt;
    const nextPlanType = options.status === 'active' ? 'monthly_15000' : sub.planType;
    const prevEndIso = sub.endAt?.toDate?.()?.toISOString?.()?.slice(0, 10) ?? '—';
    const nextEndIso = nextEndTs?.toDate?.()?.toISOString?.()?.slice(0, 10) ?? '—';

    const batch = writeBatch(db);
    batch.update(doc(db, 'subscriptions', sub.id), {
      planType: nextPlanType,
      status: options.status,
      endAt: nextEndTs,
      renewalCount: addDays > 0 ? (sub.renewalCount ?? 0) + 1 : sub.renewalCount ?? 0,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'stores', sub.storeId), {
      subscriptionStatus: options.status,
      subscriptionEndAt: nextEndTs,
      updatedAt: serverTimestamp(),
    });
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: addDays > 0 ? 'EXTEND_SUBSCRIPTION' : 'UPDATE_SUBSCRIPTION_STATUS',
      targetType: 'subscription',
      targetId: sub.id,
      details:
        addDays > 0
          ? `تمديد اشتراك متجر «${sub.storeName}» بمقدار ${addDays} يوماً`
          : `تغيير حالة اشتراك متجر «${sub.storeName}» إلى ${options.status}`,
      previousValue: `status=${sub.status}, end=${prevEndIso}`,
      newValue: `status=${options.status}, end=${nextEndIso}`,
      reason: options.reason,
    });
    await batch.commit();

    await createNotification({
      recipientId: sub.merchantId,
      recipientRole: 'merchant',
      type: 'subscription_updated',
      title: addDays > 0 ? 'تم تمديد اشتراك متجرك' : 'تم تحديث حالة اشتراك متجرك',
      body:
        addDays > 0
          ? `تم تمديد اشتراك متجر «${sub.storeName}» لمدة ${addDays} يوماً إضافياً.`
          : `حالة اشتراك متجر «${sub.storeName}» أصبحت: ${options.status}.`,
      targetView: 'merchant:subscription',
      relatedId: sub.id,
    }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `subscriptions/${sub.id}`);
  }
}

export async function getAllPaymentsForOwner(): Promise<PaymentRecord[]> {
  try {
    const q = query(collection(db, 'payments'), limit(200));
    const snap = await getDocs(q);
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) })
    );
    return rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'payments');
  }
}

export async function approvePaymentByOwner(
  actor: UserProfile,
  payment: PaymentRecord
): Promise<void> {
  try {
    const subRef = doc(db, 'subscriptions', payment.subscriptionId);
    const subSnap = await getDoc(subRef);
    const prevSub = subSnap.exists() ? (subSnap.data() as SubscriptionRecord) : null;
    const nowMs = Date.now();
    const existingEndMs = prevSub?.endAt?.toMillis?.() ?? nowMs;
    const baseMs = Math.max(nowMs, existingEndMs);
    const newEndTs = Timestamp.fromMillis(baseMs + 30 * 24 * 60 * 60 * 1000);
    const startTs = Timestamp.fromMillis(nowMs);
    const currentRenewals = prevSub?.renewalCount ?? 0;
    const prevEndIso = prevSub?.endAt?.toDate?.()?.toISOString?.()?.slice(0, 10) ?? '—';
    const nextEndIso = newEndTs.toDate().toISOString().slice(0, 10);

    const batch = writeBatch(db);
    batch.update(doc(db, 'payments', payment.id), {
      status: 'approved',
      reviewedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    batch.update(subRef, {
      planType: 'monthly_15000',
      status: 'active',
      startAt: startTs,
      endAt: newEndTs,
      renewalCount: currentRenewals + 1,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'stores', payment.storeId), {
      subscriptionStatus: 'active',
      subscriptionStartAt: startTs,
      subscriptionEndAt: newEndTs,
      updatedAt: serverTimestamp(),
    });
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: 'APPROVE_PAYMENT',
      targetType: 'payment',
      targetId: payment.id,
      details: `اعتماد دفع ${payment.amountYer} ر.ي لمتجر ${payment.storeName} (${payment.methodName})`,
      previousValue: `payment=pending, subEnd=${prevEndIso}`,
      newValue: `payment=approved, subEnd=${nextEndIso}`,
    });
    await batch.commit();

    await createNotification({
      recipientId: payment.merchantId,
      recipientRole: 'merchant',
      type: 'payment_approved',
      title: 'تم قبول الدفع وتفعيل الاشتراك',
      body: `تم اعتماد تحويل متجر «${payment.storeName}» وتمديد الاشتراك شهراً إضافياً (30 يوماً).`,
      targetView: 'merchant:subscription',
      relatedId: payment.id,
    }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payments/${payment.id}`);
  }
}

export async function rejectPaymentByOwner(
  actor: UserProfile,
  payment: PaymentRecord,
  reason: string
): Promise<void> {
  try {
    const cleanReason = reason.trim().slice(0, 400);
    const batch = writeBatch(db);
    batch.update(doc(db, 'payments', payment.id), {
      status: 'rejected',
      rejectionReason: cleanReason,
      reviewedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: 'REJECT_PAYMENT',
      targetType: 'payment',
      targetId: payment.id,
      details: `رفض دفع متجر ${payment.storeName} (${payment.methodName})`,
      previousValue: 'status=pending',
      newValue: 'status=rejected',
      reason: cleanReason,
    });
    await batch.commit();

    await createNotification({
      recipientId: payment.merchantId,
      recipientRole: 'merchant',
      type: 'payment_rejected',
      title: 'تم رفض إثبات الدفع',
      body: `السبب: ${cleanReason || 'يرجى مراجعة بيانات التحويل وإعادة الرفع.'}`,
      targetView: 'merchant:payments',
      relatedId: payment.id,
    }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `payments/${payment.id}`);
  }
}

export async function getAllPaymentMethodsForOwner(): Promise<PaymentMethodRecord[]> {
  try {
    const q = query(collection(db, 'paymentMethods'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<PaymentMethodRecord, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'paymentMethods');
  }
}

export async function savePaymentMethodByOwner(
  actor: UserProfile,
  input: {
    id?: string;
    name: string;
    beneficiaryName: string;
    accountNumber: string;
    instructions?: string;
    isActive: boolean;
  }
): Promise<string> {
  try {
    const cleanName = input.name.trim().slice(0, 80);
    const cleanBeneficiary = input.beneficiaryName.trim().slice(0, 120);
    const cleanAccount = input.accountNumber.trim().slice(0, 80);
    const cleanInstructions = (input.instructions ?? '').trim().slice(0, 500);

    if (input.id) {
      const ref = doc(db, 'paymentMethods', input.id);
      const prevSnap = await getDoc(ref);
      const prev = prevSnap.exists() ? (prevSnap.data() as PaymentMethodRecord) : null;

      const batch = writeBatch(db);
      batch.update(ref, {
        name: cleanName,
        beneficiaryName: cleanBeneficiary,
        accountNumber: cleanAccount,
        instructions: cleanInstructions,
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
      addAuditLogToBatch(batch, {
        actorId: actor.uid,
        actorEmail: actor.email,
        action: 'UPDATE_PAYMENT_METHOD',
        targetType: 'paymentMethod',
        targetId: input.id,
        details: `تحديث وسيلة الدفع: ${cleanName}`,
        previousValue: prev
          ? `name=${prev.name}, active=${prev.isActive}, account=${prev.accountNumber || '—'}`
          : undefined,
        newValue: `name=${cleanName}, active=${input.isActive}, account=${cleanAccount || '—'}`,
      });
      await batch.commit();
      return input.id;
    }

    const ref = doc(collection(db, 'paymentMethods'));
    const batch = writeBatch(db);
    batch.set(ref, {
      name: cleanName,
      beneficiaryName: cleanBeneficiary,
      accountNumber: cleanAccount,
      instructions: cleanInstructions,
      isActive: input.isActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: 'ADD_PAYMENT_METHOD',
      targetType: 'paymentMethod',
      targetId: ref.id,
      details: `إضافة وسيلة الدفع: ${cleanName}`,
      newValue: `name=${cleanName}, active=${input.isActive}`,
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'paymentMethods');
  }
}

export async function initializeDefaultPaymentTemplates(
  actor: UserProfile
): Promise<void> {
  const templates = [
    { name: 'كريمي', instructions: 'يرجى إرفاق صورة إشعار التحويل عبر الكريمي مع رقم العملية.' },
    { name: 'العمقي', instructions: 'يرجى إرفاق صورة سند التحويل عبر العمقي مع رقم المرجع.' },
    { name: 'بسيري', instructions: 'يرجى إرفاق صورة إشعار التحويل عبر بسيري مع رقم العملية.' },
  ];
  for (const tpl of templates) {
    await savePaymentMethodByOwner(actor, {
      name: tpl.name,
      beneficiaryName: '',
      accountNumber: '',
      instructions: tpl.instructions,
      isActive: false,
    });
  }
}

export async function getPlatformSettings(): Promise<PlatformSettingsRecord | null> {
  try {
    const snap = await getDoc(doc(db, 'platformSettings', 'config'));
    if (!snap.exists()) return null;
    return snap.data() as PlatformSettingsRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'platformSettings/config');
  }
}

export async function updatePlatformSettingsByOwner(
  actor: UserProfile,
  data: Omit<PlatformSettingsRecord, 'updatedAt'>
): Promise<void> {
  try {
    const ref = doc(db, 'platformSettings', 'config');
    const prevSnap = await getDoc(ref);
    const prev = prevSnap.exists() ? (prevSnap.data() as PlatformSettingsRecord) : null;

    const batch = writeBatch(db);
    batch.set(ref, {
      ...data,
      updatedAt: serverTimestamp(),
    });
    addAuditLogToBatch(batch, {
      actorId: actor.uid,
      actorEmail: actor.email,
      action: 'UPDATE_PLATFORM_SETTINGS',
      targetType: 'platformSettings',
      targetId: 'config',
      details: `تحديث إعدادات المنصة (${data.monthlyFeeYer} ر.ي / شهرياً)`,
      previousValue: prev
        ? `fee=${prev.monthlyFeeYer}, trialDays=${prev.trialDays}, name=${prev.platformNameAr}`
        : undefined,
      newValue: `fee=${data.monthlyFeeYer}, trialDays=${data.trialDays}, name=${data.platformNameAr}`,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'platformSettings/config');
  }
}

export async function getAuditLogsForOwner(): Promise<AuditLogRecord[]> {
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<AuditLogRecord, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'auditLogs');
  }
}
