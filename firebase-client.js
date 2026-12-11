import { firebaseConfig } from "./firebase-config.js?v=1";

const FIREBASE_SDK_VERSION = "12.17.1";
const FIREBASE_SDK_BASE =
  `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;

let sdkPromise = null;
let initializationPromise = null;
let anonymousAuthPromise = null;
let firebaseApp = null;
let firebaseAuth = null;
let firestoreDb = null;
let firebaseUser = null;
const linkedMemberships = new Set();
const realtimeOrderHealth = new Map();

function normalizeFirestorePart(value) {
  const result = String(value || "").trim().replace(/^#/, "");
  if (!/^[A-Za-z0-9._:-]{1,160}$/.test(result)) {
    throw new Error("Некорректный номер заказа.");
  }
  return result;
}

function orderDocumentPath(seasonId, orderId) {
  return `seasons/${normalizeFirestorePart(seasonId)}/orders/${normalizeFirestorePart(orderId)}`;
}

function isFirestorePermissionError(error) {
  const code = String(error?.code || "").toLowerCase();
  const message = String(error?.message || "").toLowerCase();
  return code.includes("permission-denied")
    || code.includes("permission_denied")
    || message.includes("insufficient permissions");
}

function isFirebaseDebugMode() {
  return ["localhost", "127.0.0.1", "[::1]"]
    .includes(window.location.hostname);
}

function loadFirebaseSdk() {
  if (!sdkPromise) {
    sdkPromise = Promise.all([
      import(`${FIREBASE_SDK_BASE}/firebase-app.js`),
      import(`${FIREBASE_SDK_BASE}/firebase-auth.js`),
      import(`${FIREBASE_SDK_BASE}/firebase-firestore.js`),
    ]).then(([appSdk, authSdk, firestoreSdk]) => ({
      appSdk,
      authSdk,
      firestoreSdk,
    }));
  }

  return sdkPromise;
}

export function initFirebase() {
  if (!initializationPromise) {
    initializationPromise = loadFirebaseSdk()
      .then(({ appSdk, authSdk, firestoreSdk }) => {
        firebaseApp = appSdk.getApps().find((app) => app.name === "[DEFAULT]")
          || appSdk.initializeApp(firebaseConfig);
        try {
          // IndexedDB может закрываться браузером при обновлении PWA или
          // сворачивании вкладки. Для анонимной авторизации достаточно
          // localStorage; память остаётся последним безопасным резервом.
          firebaseAuth = authSdk.initializeAuth(firebaseApp, {
            persistence: [
              authSdk.browserLocalPersistence,
              authSdk.inMemoryPersistence,
            ],
          });
        } catch (error) {
          // Модуль мог быть загружен повторно во время обновления service
          // worker. В этом случае используем уже созданный экземпляр Auth.
          if (String(error?.code || "") !== "auth/already-initialized") throw error;
          firebaseAuth = authSdk.getAuth(firebaseApp);
        }
        const settings = { experimentalAutoDetectLongPolling: true };
        const trustedDevice = window.TOMATO_TRUSTED_DEVICE === true ||
          window.matchMedia?.("(display-mode: standalone)")?.matches || navigator.standalone === true;
        if (trustedDevice && typeof indexedDB !== "undefined" &&
            typeof firestoreSdk.persistentLocalCache === "function" &&
            typeof firestoreSdk.persistentMultipleTabManager === "function") {
          // SDK automatically falls back to memory if IndexedDB cannot be used.
          settings.localCache = firestoreSdk.persistentLocalCache({
            tabManager: firestoreSdk.persistentMultipleTabManager(), cacheSizeBytes: 40 * 1024 * 1024,
          });
          window.TomatoEconomy?.count("firebase:persistent_requested");
        }
        firestoreDb = firestoreSdk.initializeFirestore(firebaseApp, settings);

        return {
          app: firebaseApp,
          auth: firebaseAuth,
          db: firestoreDb,
        };
      })
      .catch((error) => {
        initializationPromise = null;
        throw error;
      });
  }

  return initializationPromise;
}

function waitForInitialAuthState(auth, onAuthStateChanged) {
  return new Promise((resolve, reject) => {
    let unsubscribe = () => undefined;

    unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        unsubscribe();
        resolve(user);
      },
      (error) => {
        unsubscribe();
        reject(error);
      },
    );
  });
}

export function ensureAnonymousAuth() {
  if (!anonymousAuthPromise) {
    anonymousAuthPromise = initFirebase()
      .then(async ({ auth }) => {
        const { authSdk } = await loadFirebaseSdk();
        const existingUser = await waitForInitialAuthState(
          auth,
          authSdk.onAuthStateChanged,
        );

        firebaseUser = existingUser
          || (await authSdk.signInAnonymously(auth)).user;

        return firebaseUser;
      })
      .catch((error) => {
        anonymousAuthPromise = null;
        throw error;
      });
  }

  return anonymousAuthPromise;
}

export function getFirebaseUser() {
  return firebaseAuth ? firebaseAuth.currentUser : firebaseUser;
}

export function getFirebaseUid() {
  return getFirebaseUser()?.uid || null;
}

export function getFirestoreDb() {
  return firestoreDb;
}

async function getFirebaseContext() {
  const [{ db }, , sdk] = await Promise.all([
    initFirebase(),
    ensureAnonymousAuth(),
    loadFirebaseSdk(),
  ]);
  // Auth can change in another tab after the initial sign-in promise resolved.
  // Firestore uses the current SDK user, so tokens and authorUid must do so too.
  const user = getFirebaseUser();
  if (!user) {
    const error = new Error("Firebase-вход изменился. Повторите отправку.");
    error.code = "FIREBASE_AUTH_CHANGED";
    throw error;
  }
  return { db, user, firestoreSdk: sdk.firestoreSdk };
}

async function postJson(url, payload, timeoutMs = 20000) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "POST",
      cache: "no-store",
      // Apps Script Web App: не ставим application/json, иначе браузер
      // делает CORS preflight (OPTIONS), который Web App не обслуживает.
      // JSON всё равно передаётся строкой и читается через e.postData.contents.
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const result = await response.json();
    if (!response.ok || !result || result.success !== true) {
      const error = new Error(result?.message || "Firebase-синхронизация недоступна.");
      error.code = result?.error || "FIREBASE_BRIDGE_UNAVAILABLE";
      throw error;
    }
    return result;
  } finally {
    window.clearTimeout(timeout);
  }
}

function membershipKey(seasonId, orderId, uid) {
  return `${normalizeFirestorePart(seasonId)}|${normalizeFirestorePart(orderId)}|${uid}`;
}

export async function linkRealtimeOrder({ apiUrl, orderId, chatToken, seasonId = "", knownUid = "", allowReuse = false, forceLink = false }) {
  const { db, user, firestoreSdk } = await getFirebaseContext();
  // Reuse only after a recent authoritative Sheets check of the same access,
  // with the same Firebase UID and an actual server-confirmed membership.
  // No local or offline Firestore snapshot is a permission proof.
  if (!forceLink && allowReuse && seasonId && knownUid === user.uid &&
      typeof firestoreSdk.getDocFromServer === "function") {
    const memberRef = firestoreSdk.doc(db, `${orderDocumentPath(seasonId, orderId)}/members/${user.uid}`);
    try {
      window.TomatoEconomy?.count("firebase:membership_probe");
      const member = await firestoreSdk.getDocFromServer(memberRef);
      const data = member.exists() ? member.data() : null;
      if (data && data.uid === user.uid && data.role === "client" &&
          String(data.seasonId) === String(seasonId) &&
          normalizeFirestorePart(data.orderId) === normalizeFirestorePart(orderId) &&
          user.uid === getFirebaseUser()?.uid) {
        linkedMemberships.add(membershipKey(seasonId, orderId, user.uid));
        window.TomatoEconomy?.count("firebase:link_reused");
        return { success: true, seasonId, orderId, uid: user.uid, memberCreated: true };
      }
    } catch (error) {
      if (!isFirestorePermissionError(error)) throw error; // no retry storm on quota/network failure
    }
  }
  window.TomatoEconomy?.count("gas:chat_firestore_link");
  const firebaseIdToken = await user.getIdToken();
  const result = await postJson(apiUrl, {
    action: "chat_firestore_link",
    orderId,
    chatToken,
    firebaseIdToken,
  }, 30000);

  const linkedSeasonId = String(result?.seasonId || "");
  if (!linkedSeasonId) {
    throw new Error("Firebase не вернул сезон заказа.");
  }

  // Не считаем link успешным только по ответу Apps Script: проверяем
  // membership тем же Firebase Auth UID, которым затем пишет браузер.
  const memberRef = firestoreSdk.doc(
    db,
    `${orderDocumentPath(linkedSeasonId, orderId)}/members/${user.uid}`,
  );
  const memberSnapshot = await (firestoreSdk.getDocFromServer || firestoreSdk.getDoc)(memberRef);
  if (!memberSnapshot.exists()) {
    const error = new Error("Firebase-доступ к заказу не создан.");
    error.code = "FIREBASE_MEMBER_NOT_CREATED";
    throw error;
  }

  linkedMemberships.add(membershipKey(linkedSeasonId, orderId, user.uid));
  return { ...result, seasonId: linkedSeasonId, uid: user.uid, memberCreated: true };
}

function firestoreDate(value, fallback = "") {
  if (value && typeof value.toDate === "function") return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return String(value || fallback || "");
}

function realtimeMessage(documentSnapshot) {
  const data = documentSnapshot.data() || {};
  const isPaymentStatus = data.eventKind === "payment_status";
  return {
    messageId: String(data.messageId || documentSnapshot.id),
    orderId: String(data.orderId || ""),
    sender: isPaymentStatus ? "system" : String(data.sender || "system"),
    type: isPaymentStatus ? "system" : String(data.type || "text"),
    text: String(data.text || ""),
    attachmentId: String(data.attachmentId || ""),
    attachment: data.attachment || null,
    snapshot: data.snapshot || null,
    clientMessageId: String(data.clientMessageId || ""),
    createdAt: Number.isFinite(Date.parse(data.createdAtIso)) ? String(data.createdAtIso) : firestoreDate(data.createdAt),
    eventKind: String(data.eventKind || ""),
    paymentStatus: String(data.paymentStatus || ""),
    paidAmount: Number(data.paidAmount) || 0,
    total: Number(data.total) || 0,
    revision: String(data.revision || data.clientMessageId || ""),
    source: String(data.source || ""),
  };
}

function withoutPreActivationPaymentStatuses(messages) {
  const firstClientIndex = messages.findIndex((message) => message.sender === "client");
  return messages.filter((message, index) => !(
    message.eventKind === "payment_status"
    && message.source === "pult_payment"
    && (firstClientIndex < 0 || index < firstClientIndex)
  ));
}

function isRealtimeNotificationCompanion(message) {
  if (!message || message.sender !== "system") return false;
  const orderId = String(message.orderId || "").trim().replace(/^#/, "");
  const notificationId = message.snapshot && message.snapshot.notificationId;
  const messageId = String(message.messageId || "");
  return typeof notificationId === "string" && Boolean(messageId) &&
    /^\d{5,}$/.test(orderId) && notificationId.length <= 160 &&
    !/[^A-Za-z0-9._:-]/.test(notificationId) &&
    new RegExp("^order_change_" + orderId + "_[A-Za-z0-9._:-]+$").test(notificationId) &&
    notificationId !== messageId;
}

function messagePreview(message) {
  if (message.text) return message.text;
  if (message.type === "order_card") return "Карточка заказа";
  if (message.type === "payment_card") return "Реквизиты для оплаты";
  if (message.type === "attachment") return "Вложение";
  return "Сообщение";
}

export function isRealtimeOrderHealthy(seasonId, orderId) {
  const entry = realtimeOrderHealth.get(orderDocumentPath(seasonId, orderId));
  return Boolean(entry?.healthy && !entry.closed && navigator.onLine !== false
    && entry.uid === getFirebaseUser()?.uid);
}

export async function subscribeRealtimeOrder({ seasonId, orderId, viewer, onData, onError }) {
  const { db, user, firestoreSdk } = await getFirebaseContext();
  const basePath = orderDocumentPath(seasonId, orderId);
  const orderRef = firestoreSdk.doc(db, basePath);
  const messagesQuery = firestoreSdk.query(
    firestoreSdk.collection(db, `${basePath}/messages`),
    firestoreSdk.orderBy("createdAt", "asc"),
  );
  const readRef = firestoreSdk.doc(db, `${basePath}/readStates/${user.uid}`);
  let orderData = null;
  let orderFromCache = true;
  let messagesFromCache = true;
  let readFromCache = true;
  let orderConfirmed = false, messagesConfirmed = false, readConfirmed = false;
  let orderPending = false, messagesPending = false, readPending = false;
  let messages = [];
  let readAt = 0;
  let lastEmittedSignature = "";
  const health = { uid: user.uid, healthy: false, closed: false };
  realtimeOrderHealth.set(basePath, health);
  const setHealth = (healthy) => {
    if (health.closed || realtimeOrderHealth.get(basePath) !== health || health.healthy === healthy) return;
    health.healthy = healthy;
    window.dispatchEvent?.(new CustomEvent("tomato-chat-realtime-health", {
      detail: { seasonId, orderId, healthy },
    }));
  };
  const loseHealth = () => {
    orderFromCache = true;
    messagesFromCache = true;
    readFromCache = true;
    setHealth(false);
  };
  window.addEventListener?.("offline", loseHealth);

  const emit = () => {
    if (health.closed) return;
    const confirmed = Boolean(orderData && orderConfirmed && messagesConfirmed && readConfirmed &&
      !orderFromCache && !messagesFromCache && !readFromCache && navigator.onLine !== false
      && health.uid === getFirebaseUser()?.uid);
    setHealth(confirmed);
    // Pending writes are not connection loss: the optimistic UI already shows
    // them. Wait for their server echo without launching an archive catch-up.
    // Cached snapshots are not permission proofs or authoritative unread data.
    if (!confirmed || orderPending || messagesPending || readPending || typeof onData !== "function") return;
    const order = orderData.order || {};
    const visibleMessages = withoutPreActivationPaymentStatuses(messages).slice()
      .sort((left, right) => (Date.parse(left.createdAt) || 0) - (Date.parse(right.createdAt) || 0));
    const payment = orderData.paymentMessage;
    if (orderData.source === "appscript" && (orderData.chatCreated || orderData.isActive)
      && payment?.messageId && payment.sender === "system" && payment.type === "system"
      && String(payment.orderId).replace(/^#/, "") === String(orderId).replace(/^#/, "")
      && String(payment.seasonId) === String(seasonId)
      && payment.snapshot?.revision === order.revision && payment.snapshot?.status === order.status
      && Number(payment.snapshot?.prepayment) === Number(order.prepayment)
      && Number(payment.snapshot?.total) === Number(order.total)
      && !visibleMessages.some(message => message.messageId === payment.messageId)) {
      // Same archived event in the order snapshot: independent SDK callbacks
      // cannot expose a completed payment without its confirmation bubble.
      visibleMessages.push(realtimeMessage({ id: payment.messageId, data: () => payment }));
      visibleMessages.sort((left, right) => (Date.parse(left.createdAt) || 0) - (Date.parse(right.createdAt) || 0));
    }
    const signature = JSON.stringify([orderData, visibleMessages, readAt, orderFromCache]);
    if (signature === lastEmittedSignature) return;
    const unread = visibleMessages.filter((message) => (
      (viewer === "seller"
        ? message.sender === "client"
        : message.sender === "seller" || (message.sender === "system" && !isRealtimeNotificationCompanion(message)))
      && (Date.parse(message.createdAt || "") || 0) > readAt
    )).length;
    const last = visibleMessages.length ? visibleMessages[visibleMessages.length - 1] : null;
    onData({
      success: true,
      seasonId: String(orderData.seasonId || seasonId),
      order,
      summary: {
        chatCreated: Boolean(orderData.chatCreated),
        isActive: Boolean(orderData.isActive),
        contactChannel: String(orderData.contactChannel || ""),
        orderId: order.orderId || orderId,
        status: order.status || orderData.status || "unpaid",
        statusLabel: order.statusLabel || orderData.statusLabel || "",
        total: Number(order.total ?? orderData.total) || 0,
        prepayment: Number(order.prepayment ?? orderData.prepayment) || 0,
        debt: Number(order.debt ?? orderData.debt) || 0,
        source: String(orderData.source || ""),
        sourceUpdatedAt: firestoreDate(orderData.updatedAt, orderData.updatedAtIso),
        revision: String(orderData.revision || ""),
        realtimeFromCache: orderFromCache,
        unread,
        lastMessage: last ? messagePreview(last) : "Сообщений пока нет",
        lastAt: last?.createdAt || "",
        attachmentBytes: Number(orderData.attachmentBytes) || 0,
        attachmentRemainingBytes: Math.max(1024 * 1024 - (Number(orderData.attachmentBytes) || 0), 0),
      },
      messagesMode: "full",
      messages: visibleMessages,
      realtime: true,
    });
    lastEmittedSignature = signature;
  };

  const fail = (error) => {
    loseHealth();
    if (typeof onError === "function") onError(error);
  };
  window.TomatoEconomy?.count("firebase:chat_subscriptions", 3);
  const unsubscribers = [
    firestoreSdk.onSnapshot(orderRef, { includeMetadataChanges: true }, (snapshot) => {
      orderFromCache = Boolean(snapshot.metadata.fromCache);
      orderPending = Boolean(snapshot.metadata.hasPendingWrites);
      if (!orderFromCache && !orderPending) {
        orderData = snapshot.exists() ? snapshot.data() : null;
        orderConfirmed = true;
      }
      emit();
    }, fail),
    firestoreSdk.onSnapshot(messagesQuery, { includeMetadataChanges: true }, (snapshot) => {
      messagesFromCache = Boolean(snapshot.metadata.fromCache);
      messagesPending = Boolean(snapshot.metadata.hasPendingWrites);
      if (!messagesFromCache && !messagesPending) {
        window.TomatoEconomy?.count("firebase:message_snapshot_events");
        window.TomatoEconomy?.count("firebase:message_doc_changes", snapshot.docChanges().length);
        messages = snapshot.docs.map(realtimeMessage);
        messagesConfirmed = true;
      }
      emit();
    }, fail),
    firestoreSdk.onSnapshot(readRef, { includeMetadataChanges: true }, (snapshot) => {
      readFromCache = Boolean(snapshot.metadata.fromCache);
      readPending = Boolean(snapshot.metadata.hasPendingWrites);
      if (!readFromCache && !readPending) {
        const data = snapshot.exists() ? snapshot.data() : {};
        readAt = Date.parse(firestoreDate(data.readAt, data.readAtIso)) || 0;
        readConfirmed = true;
      }
      emit();
    }, fail),
  ];
  // onSnapshot is the only Firestore read transport. Cached/error/offline
  // snapshots release the existing GS history fallback; no parallel polling.
  return () => {
    setHealth(false);
    health.closed = true;
    if (realtimeOrderHealth.get(basePath) === health) realtimeOrderHealth.delete(basePath);
    window.removeEventListener?.("offline", loseHealth);
    unsubscribers.forEach((unsubscribe) => unsubscribe());
  };
}

export async function sendRealtimeText({ apiUrl, seasonId, orderId, chatToken, sender, text, messageId, createdAt = new Date().toISOString() }) {
  const { db, user, firestoreSdk } = await getFirebaseContext();
  const safeClientMessageId = normalizeFirestorePart(messageId);
  const safeMessageId = normalizeFirestorePart(
    safeClientMessageId.startsWith("msg_")
      ? safeClientMessageId
      : `msg_${safeClientMessageId}`,
  );
  const safeOrderId = normalizeFirestorePart(orderId);
  const createdAtIso = Number.isFinite(Date.parse(createdAt)) ? createdAt : new Date().toISOString();

  let activeSeasonId = String(seasonId || "");
  let membership = membershipKey(activeSeasonId, orderId, user.uid);
  if (!linkedMemberships.has(membership)) {
    const linkResult = await linkRealtimeOrder({ apiUrl, orderId, chatToken });
    activeSeasonId = String(linkResult?.seasonId || activeSeasonId);
    membership = membershipKey(activeSeasonId, orderId, user.uid);
  }

  const message = {
    messageId: safeMessageId,
    seasonId: normalizeFirestorePart(activeSeasonId),
    orderId: safeOrderId,
    sender,
    type: "text",
    text: String(text || "").trim(),
    attachmentId: "",
    attachment: null,
    snapshot: null,
    clientMessageId: safeClientMessageId,
    createdAt: firestoreSdk.serverTimestamp(),
    createdAtIso,
    authorUid: user.uid,
    source: "firestore",
  };
  if (!message.text || message.text.length > 2000) {
    throw new Error("Некорректный текст сообщения.");
  }

  const makeMessageRef = (season) => firestoreSdk.doc(
    db,
    `${orderDocumentPath(season, orderId)}/messages/${safeMessageId}`,
  );

  let messageRef = makeMessageRef(activeSeasonId);
  try {
    await firestoreSdk.setDoc(messageRef, message);
  } catch (error) {
    if (!isFirestorePermissionError(error)) throw error;

    // UID мог смениться или membership мог быть удалён. Один раз
    // перепривязываем заказ и повторяем запись.
    linkedMemberships.delete(membership);
    const linkResult = await linkRealtimeOrder({ apiUrl, orderId, chatToken });
    activeSeasonId = String(linkResult?.seasonId || activeSeasonId);
    message.seasonId = normalizeFirestorePart(activeSeasonId);
    message.authorUid = String(linkResult.uid || user.uid);
    messageRef = makeMessageRef(activeSeasonId);

    try {
      await firestoreSdk.setDoc(messageRef, message);
    } catch (retryError) {
      if (!isFirestorePermissionError(retryError)) throw retryError;

      // setDoc существующего документа считается update, а Rules запрещают
      // update. Для повторной доставки того же outbox-id это уже успех.
      const existing = await firestoreSdk.getDoc(messageRef);
      const existingData = existing.exists() ? existing.data() : null;
      if (
        !existingData
        || String(existingData.authorUid || "") !== message.authorUid
        || String(existingData.messageId || "") !== safeMessageId
      ) {
        throw retryError;
      }
    }
  }

  // Firestore уже принял сообщение, поэтому второй участник не ждёт медленную
  // запись архива Apps Script. Outbox очистится после отдельного relay.
  const relayAcknowledged = acknowledgeRealtimeMessage({
    apiUrl,
    orderId,
    chatToken,
    messageId:safeMessageId,
    sender,
  });

  return {
    success: true,
    message: {
      ...message,
      createdAt: createdAtIso,
      orderId,
    },
    relayAcknowledged,
  };
}

const waitForRelayRetry = () => new Promise((resolve) => {
  window.setTimeout(resolve,2500);
});

export async function acknowledgeRealtimeMessage({
  apiUrl,
  orderId,
  chatToken = "",
  messageId,
  sender = "client",
}) {
  const { user } = await getFirebaseContext();
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const firebaseIdToken = await user.getIdToken();
      return await postJson(apiUrl, {
        action: sender === "seller" ? "chat_firestore_seller_notify" : "chat_firestore_notify",
        orderId,
        chatToken,
        messageId,
        firebaseIdToken,
      }, 45000);
    } catch (error) {
      lastError = error;
      if (attempt === 0) await waitForRelayRetry();
    }
  }
  throw lastError;
}

export async function markRealtimeRead({ seasonId, orderId, viewer }) {
  const { db, user, firestoreSdk } = await getFirebaseContext();
  await firestoreSdk.setDoc(
    firestoreSdk.doc(db, `${orderDocumentPath(seasonId, orderId)}/readStates/${user.uid}`),
    {
      uid: user.uid,
      viewer,
      readAt: firestoreSdk.serverTimestamp(),
      readAtIso: new Date().toISOString(),
    },
  );
}

window.tomatoRealtime = Object.freeze({
  linkOrder: linkRealtimeOrder,
  subscribeOrder: subscribeRealtimeOrder,
  sendText: sendRealtimeText,
  acknowledgeMessage: acknowledgeRealtimeMessage,
  markRead: markRealtimeRead,
  ready: getFirebaseContext,
  isHealthy: isRealtimeOrderHealthy,
});

async function connectFirebaseInBackground() {
  try {
    await initFirebase();
    const user = await ensureAnonymousAuth();

    if (isFirebaseDebugMode()) {
      console.info("Firebase connected");
      console.info("Anonymous UID:", user.uid);
    }
  } catch (error) {
    console.warn(
      "Firebase unavailable. The catalog continues without Firebase.",
      error,
    );
  }
}

void connectFirebaseInBackground();
