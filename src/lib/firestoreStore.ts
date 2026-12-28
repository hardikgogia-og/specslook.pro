import {
  collection,
  doc,
  setDoc,
  updateDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  serverTimestamp,
  increment,
  arrayUnion,
  type QueryDocumentSnapshot,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from './firebase.ts';

export interface CompactEyePower {
  sph: string;
  cyl: string;
  axis: string;
  add?: string;
}

export interface CompactManualRx {
  od: CompactEyePower;
  os: CompactEyePower;
  pd: string;
}

export interface CompactOrderItemRx {
  od: CompactEyePower;
  os: CompactEyePower;
  pd: string;
  rxPhoto: string;
  rxUrl: string;
}

export interface CompactOrderItem {
  id: string;
  name: string;
  qty: number;
  price: number;
  lensType: string;
  rx: CompactOrderItemRx | null;
}

export type FirestorePayStatus = 'pending' | 'paid' | 'failed';
export type FirestoreOrderStatus =
  | 'processing'
  | 'lens_fitting'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface FirestoreOrderRecord {
  docId: string;
  txnid: string;
  custPhone: string;
  custName: string;
  custEmail: string;
  address: string;
  city: string;
  items: CompactOrderItem[];
  total: number;
  payStatus: FirestorePayStatus;
  status: FirestoreOrderStatus;
  courier: string;
  tracking: string;
  estimatedDeliveryDate?: string;
  createdAt: any;
}

export interface FirestoreCustomerRecord {
  docId: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  latestRx?: CompactManualRx | null;
  totalOrders: number;
  lastOrderAt: any;
}

export interface FirestoreEyeTestRecord {
  docId: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  preferredDate: string;
  preferredSlot: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: any;
}

export function sanitizePhoneId(phone: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits.slice(0, 15);
}

function clampStr(value: string | undefined | null, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

export function normalizeManualRx(rx?: Partial<CompactManualRx> | null): CompactManualRx | null {
  if (!rx || (!rx.od && !rx.os && !rx.pd)) return null;
  const odAdd = clampStr(rx.od?.add, 20);
  const osAdd = clampStr(rx.os?.add, 20);
  return {
    od: {
      sph: clampStr(rx.od?.sph || '0.00', 20),
      cyl: clampStr(rx.od?.cyl || '0.00', 20),
      axis: clampStr(rx.od?.axis || '0', 20),
      ...(odAdd && odAdd !== 'None' ? { add: odAdd } : {}),
    },
    os: {
      sph: clampStr(rx.os?.sph || '0.00', 20),
      cyl: clampStr(rx.os?.cyl || '0.00', 20),
      axis: clampStr(rx.os?.axis || '0', 20),
      ...(osAdd && osAdd !== 'None' ? { add: osAdd } : {}),
    },
    pd: clampStr(rx.pd || '63', 40),
  };
}

/**
 * Deduplicated customer upsert keyed by sanitized phone.
 * Used right before PayU redirect (totalOrders incremented by 1) and on Home Eye Test booking.
 */
export async function upsertCustomerProfile(params: {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  latestRx?: CompactManualRx | null;
  incrementOrderCount: boolean;
}): Promise<void> {
  const phoneId = sanitizePhoneId(params.phone);
  if (!phoneId || phoneId.length < 10) {
    throw new Error('Valid 10-digit phone number is required.');
  }

  const customerRef = doc(db, 'customers', phoneId);
  const cleanRx = normalizeManualRx(params.latestRx);

  const payload: Record<string, any> = {
    name: clampStr(params.name, 120),
    email: clampStr(params.email, 160),
    phone: phoneId,
    address: clampStr(params.address, 400),
    city: clampStr(params.city, 80),
    totalOrders: increment(params.incrementOrderCount ? 1 : 0),
    lastOrderAt: serverTimestamp(),
  };

  if (cleanRx) {
    payload.latestRx = cleanRx;
  }

  try {
    await setDoc(customerRef, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `customers/${phoneId}`);
  }
}

/**
 * Saves lightweight compact order document keyed by PayU txnid right before gateway redirect.
 */
export async function createFirestoreOrder(params: {
  txnid: string;
  custPhone: string;
  custName: string;
  custEmail: string;
  address: string;
  city: string;
  items: CompactOrderItem[];
  total: number;
}): Promise<void> {
  const txnid = clampStr(params.txnid, 64);
  const custPhone = sanitizePhoneId(params.custPhone);
  if (!txnid) throw new Error('Transaction ID is required.');

  const compactItems: CompactOrderItem[] = params.items.slice(0, 20).map((it) => ({
    id: clampStr(it.id, 64),
    name: clampStr(it.name, 160),
    qty: Math.max(1, Number(it.qty) || 1),
    price: Math.max(0, Number(it.price) || 0),
    lensType: clampStr(it.lensType || 'Standard', 100),
    rx: it.rx
      ? (() => {
          const odAdd = clampStr(it.rx.od?.add, 20);
          const osAdd = clampStr(it.rx.os?.add, 20);
          return {
            od: {
              sph: clampStr(it.rx.od?.sph || '0.00', 20),
              cyl: clampStr(it.rx.od?.cyl || '0.00', 20),
              axis: clampStr(it.rx.od?.axis || '0', 20),
              ...(odAdd && odAdd !== 'None' ? { add: odAdd } : {}),
            },
            os: {
              sph: clampStr(it.rx.os?.sph || '0.00', 20),
              cyl: clampStr(it.rx.os?.cyl || '0.00', 20),
              axis: clampStr(it.rx.os?.axis || '0', 20),
              ...(osAdd && osAdd !== 'None' ? { add: osAdd } : {}),
            },
            pd: clampStr(it.rx.pd || '63', 40),
            rxPhoto: it.rx.rxPhoto ? String(it.rx.rxPhoto).slice(0, 90000) : '',
            rxUrl: clampStr(it.rx.rxUrl || '', 500),
          };
        })()
      : null,
  }));

  const orderDoc = {
    txnid,
    custPhone,
    custName: clampStr(params.custName, 120),
    custEmail: clampStr(params.custEmail, 160),
    address: clampStr(params.address, 400),
    city: clampStr(params.city, 80),
    items: compactItems,
    total: Math.max(0, Number(params.total) || 0),
    payStatus: 'pending' as const,
    status: 'processing' as const,
    courier: '',
    tracking: '',
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', txnid), orderDoc);
    // Also register in PII-free phone lookup index so customer can track by mobile number
    if (custPhone.length >= 10) {
      await indexOrderPhone(custPhone, txnid).catch(() => {});
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${txnid}`);
  }
}

/**
 * Adds a single order ID to the PII-free phone lookup index (order_phone_index/{phone10}).
 */
export async function indexOrderPhone(phone: string, txnid: string): Promise<void> {
  const phoneId = sanitizePhoneId(phone);
  const cleanTxn = clampStr(txnid, 64);
  if (!/^[0-9]{10,15}$/.test(phoneId) || cleanTxn.length < 4) return;
  try {
    await setDoc(
      doc(db, 'order_phone_index', phoneId),
      {
        orderIds: arrayUnion(cleanTxn),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Order phone index update note:', err);
  }
}

/**
 * Looks up order IDs associated with an exact 10-digit mobile number.
 * Returns [] if none are indexed yet.
 */
export async function lookupOrderIdsByPhone(phone: string): Promise<string[]> {
  const phoneId = sanitizePhoneId(phone);
  if (!/^[0-9]{10,15}$/.test(phoneId)) return [];
  try {
    const snap = await getDoc(doc(db, 'order_phone_index', phoneId));
    if (!snap.exists()) return [];
    const data = snap.data();
    return Array.isArray(data?.orderIds)
      ? data.orderIds.filter((id: unknown): id is string => typeof id === 'string' && id.length >= 4)
      : [];
  } catch {
    return [];
  }
}

/**
 * Admin helper: backfills existing Firestore orders into order_phone_index/{phone10}
 * so customers can track older orders by mobile number as well.
 */
export async function backfillOrderPhoneIndex(
  orders: Array<{ docId: string; txnid?: string; custPhone?: string }>
): Promise<number> {
  const grouped = new Map<string, Set<string>>();
  for (const ord of orders) {
    const phoneId = sanitizePhoneId(ord.custPhone || '');
    const orderId = clampStr(ord.docId || ord.txnid || '', 64);
    if (!/^[0-9]{10,15}$/.test(phoneId) || orderId.length < 4) continue;
    if (!grouped.has(phoneId)) grouped.set(phoneId, new Set());
    grouped.get(phoneId)!.add(orderId);
  }

  let syncedPhones = 0;
  for (const [phoneId, idSet] of grouped.entries()) {
    try {
      const ref = doc(db, 'order_phone_index', phoneId);
      const existingSnap = await getDoc(ref);
      const existingIds: string[] = existingSnap.exists() && Array.isArray(existingSnap.data()?.orderIds)
        ? existingSnap.data().orderIds
        : [];
      const merged = Array.from(new Set([...existingIds, ...Array.from(idSet)])).slice(0, 50);
      // Skip write if already completely indexed
      if (existingSnap.exists() && merged.length === existingIds.length) {
        continue;
      }
      await setDoc(ref, {
        orderIds: merged,
        updatedAt: serverTimestamp(),
      });
      syncedPhones++;
    } catch (err) {
      console.warn(`Backfill phone index note for ${phoneId}:`, err);
    }
  }
  return syncedPhones;
}

/**
 * Updates payStatus ('paid' | 'failed') on PayU callback return.
 * When signed in as admin, queries orders by txnid; for public shopper return,
 * updates the deterministic txnid document directly without exposing PII reads.
 */
export async function updateOrderPayStatusByTxnid(
  txnid: string,
  payStatus: 'paid' | 'failed'
): Promise<void> {
  const cleanTxn = clampStr(txnid, 64);
  if (!cleanTxn) return;

  try {
    if (auth.currentUser) {
      const q = query(
        collection(db, 'orders'),
        where('txnid', '==', cleanTxn),
        limit(1)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        await updateDoc(snap.docs[0].ref, { payStatus });
        return;
      }
    }
    await updateDoc(doc(db, 'orders', cleanTxn), { payStatus });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${cleanTxn}`);
  }
}

/**
 * Updates prescription items on an order post-checkout and syncs latestRx on customer doc.
 */
export async function attachPostCheckoutRxToFirestore(params: {
  txnid: string;
  custPhone: string;
  custName: string;
  custEmail: string;
  address: string;
  city: string;
  items: CompactOrderItem[];
  latestRx?: CompactManualRx | null;
}): Promise<void> {
  const cleanTxn = clampStr(params.txnid, 64);
  if (!cleanTxn) return;

  try {
    await updateDoc(doc(db, 'orders', cleanTxn), {
      items: params.items.slice(0, 20),
    });

    if (params.latestRx) {
      await upsertCustomerProfile({
        name: params.custName,
        email: params.custEmail,
        phone: params.custPhone,
        address: params.address,
        city: params.city,
        latestRx: params.latestRx,
        incrementOrderCount: false,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${cleanTxn}`);
  }
}

/**
 * Saves Home Eye Test booking into eye_tests collection and deduplicates customer profile.
 */
export async function createEyeTestBooking(params: {
  name: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  preferredDate: string;
  preferredSlot: string;
}): Promise<string> {
  const phoneId = sanitizePhoneId(params.phone);
  const bookingId = `et_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

  try {
    await upsertCustomerProfile({
      name: params.name,
      email: params.email || '',
      phone: phoneId,
      address: params.address,
      city: params.city,
      incrementOrderCount: false,
    });

    await setDoc(doc(db, 'eye_tests', bookingId), {
      name: clampStr(params.name, 120),
      phone: phoneId,
      address: clampStr(params.address, 400),
      city: clampStr(params.city, 80),
      preferredDate: clampStr(params.preferredDate, 30),
      preferredSlot: clampStr(params.preferredSlot, 60),
      status: 'scheduled',
      createdAt: serverTimestamp(),
    });

    return bookingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `eye_tests/${bookingId}`);
  }
}

// =========================================================================
// READ-OPTIMIZED MERCHANT PORTAL QUERIES (ADMIN ONLY)
// =========================================================================

export function subscribeRecentOrders(
  limitCount: number,
  onData: (
    orders: FirestoreOrderRecord[],
    lastDoc: QueryDocumentSnapshot<DocumentData> | null
  ) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'orders'),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: FirestoreOrderRecord[] = snapshot.docs.map((d) => ({
        docId: d.id,
        ...(d.data() as Omit<FirestoreOrderRecord, 'docId'>),
      }));
      const lastDoc = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
      onData(rows, lastDoc);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      } catch {}
    }
  );
}

export async function fetchMoreOrders(
  afterDoc: QueryDocumentSnapshot<DocumentData>,
  limitCount = 50
): Promise<{
  orders: FirestoreOrderRecord[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
}> {
  try {
    const q = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      startAfter(afterDoc),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    const orders: FirestoreOrderRecord[] = snap.docs.map((d) => ({
      docId: d.id,
      ...(d.data() as Omit<FirestoreOrderRecord, 'docId'>),
    }));
    const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    return { orders, lastDoc };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function fetchRecentEyeTests(
  limitCount = 50,
  afterDoc?: QueryDocumentSnapshot<DocumentData> | null
): Promise<{
  eyeTests: FirestoreEyeTestRecord[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
}> {
  try {
    const q = afterDoc
      ? query(
          collection(db, 'eye_tests'),
          orderBy('createdAt', 'desc'),
          startAfter(afterDoc),
          limit(limitCount)
        )
      : query(
          collection(db, 'eye_tests'),
          orderBy('createdAt', 'desc'),
          limit(limitCount)
        );
    const snap = await getDocs(q);
    const eyeTests: FirestoreEyeTestRecord[] = snap.docs.map((d) => ({
      docId: d.id,
      ...(d.data() as Omit<FirestoreEyeTestRecord, 'docId'>),
    }));
    const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    return { eyeTests, lastDoc };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'eye_tests');
  }
}

export async function fetchRecentCustomers(
  limitCount = 50,
  afterDoc?: QueryDocumentSnapshot<DocumentData> | null
): Promise<{
  customers: FirestoreCustomerRecord[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
}> {
  try {
    const q = afterDoc
      ? query(
          collection(db, 'customers'),
          orderBy('lastOrderAt', 'desc'),
          startAfter(afterDoc),
          limit(limitCount)
        )
      : query(
          collection(db, 'customers'),
          orderBy('lastOrderAt', 'desc'),
          limit(limitCount)
        );
    const snap = await getDocs(q);
    const customers: FirestoreCustomerRecord[] = snap.docs.map((d) => ({
      docId: d.id,
      ...(d.data() as Omit<FirestoreCustomerRecord, 'docId'>),
    }));
    const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    return { customers, lastDoc };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'customers');
  }
}

export async function updateFirestoreOrderStatus(
  orderDocId: string,
  updates: {
    status: FirestoreOrderStatus;
    courier: string;
    tracking: string;
    estimatedDeliveryDate?: string;
  }
): Promise<void> {
  try {
    const payload: Record<string, any> = {
      status: updates.status,
      courier: clampStr(updates.courier, 100),
      tracking: clampStr(updates.tracking, 100),
    };
    if (updates.estimatedDeliveryDate !== undefined) {
      payload.estimatedDeliveryDate = clampStr(updates.estimatedDeliveryDate, 40);
    }
    await updateDoc(doc(db, 'orders', orderDocId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderDocId}`);
  }
}

export async function updateFirestoreOrderDeliveryDate(
  orderDocId: string,
  estimatedDeliveryDate: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderDocId), {
      estimatedDeliveryDate: clampStr(estimatedDeliveryDate, 40),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderDocId}`);
  }
}

export async function updateFirestoreEyeTestStatus(
  testDocId: string,
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'eye_tests', testDocId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `eye_tests/${testDocId}`);
  }
}
