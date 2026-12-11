(function () {
  "use strict";

  const CHAT_DB_NAME = "tomato-order-chat-v1";
  const CHAT_DB_VERSION = 3;
  const CHAT_SEASON_KEY = "tomatoChatSeasonId";
  const CHAT_CONFIG_KEY = "tomatoChatSeasonConfig";
  const CHAT_POLL_FAST_INTERVAL = 3000;
  const CHAT_POLL_IDLE_INTERVAL = 15000;
  // Temporary season rescue: Firestore can remain nominally healthy after quota exhaustion.
  const CHAT_ARCHIVE_WATCHDOG_INTERVAL = 15000;
  const VIEW_SUMMARY_COALESCE_MS = 15000;
  const CHAT_POLL_FAST_WINDOW = 60000;
  const ORDER_STATUS_GS_FALLBACK_INTERVAL = 15000;
  const CHAT_PUSH_SNOOZE_KEY = "tomatoChatPushSnoozedUntil";
  const CHAT_PUSH_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
  const CUSTOMER_PUSH_API_BASE = "https://pult-sezona.asahi-higashi.chatgpt.site/api/push/customer";

  const CHAT_SELLER_DELAY = 6000;

const CHAT_PAYMENT = {
  sbpPhone: "+79036094545",

  banks: [
    {
      name: "СБЕРБАНК",
      logo: "./tomato/sber.png"
    },
    {
      name: "Т-БАНК",
      logo: "./tomato/tbank.png"
    }
  ],

  recipient: "Анатолий Дмитриевич С.",

  paymentText:
    "В назначении платежа ничего указывать не нужно. Чек скидывайте пожалуйста сюда в переписку."
};

  const CHAT_TARGET_IMAGE_BYTES = 350 * 1024;
  const CHAT_ATTACHMENT_LIMIT = 1024 * 1024;
  const CHAT_ATTACHMENT_PREPARE_TIMEOUT_MS = 12000;
  const CHAT_ATTACHMENT_CACHE_MAX = 10;
  const chatApiUrl = () => `${CATALOG_API_URL}?chat=1`;

  const state = {
    config: null,
    summaries: new Map(),
    // Статус/суммы заказа, подтверждённые Apps Script (Google Sheets).
    // Firestore может сигнализировать об изменении, но не перезаписывает эту истину.
    authoritativeOrders: new Map(),
    authoritativeOrderVersions: new Map(),
    statusRefreshTimer: 0,
    statusRefreshPromise: null,
    statusRefreshQueued: false,
    summaryRefreshSequence: 0,
    summariesRefreshPromise: null,
    summariesRefreshQueued: false,
    lastStatusSummaryAt: 0,
    orderStatusSourceVersions: new Map(),
    orderResetPromises: new Map(),
    orderResetVersions: new Map(),
    firestoreStatusSignals: new Map(),
    firestoreStatusVersions: new Map(),
    access: new Map(),
    chatCache: new Map(),
    current: null,
    pendingFile: null,
    preparingAttachment: null,
    sendingAttachments: 0,
    shareOrderId: "",
    pollTimer: 0,
    pollDueAt: 0,
    chatActivityAt: 0,
    chatHistoryCheckedAt: new Map(),
    chatCatchupNeeded: new Set(),
    chatPushCatchup: null,
    lastViewSummarySuccessAt: 0,
    lastViewSummaryIdentity: "",
    sellerRevealTimer: 0,
    pushPromptTimer: 0,
    pushSyncPromise: null,
    pushPendingAccess: new Map(),
    pushSyncSuccessAt: new Map(),
    pushSyncDeniedAt: new Map(),
    pollFailures: 0,
    objectUrls: new Set(),
    attachmentBlobs: new Map(),
    attachmentFetches: new Map(),
    createPromises: new Map(),
    readStates: new Map(),
    memoryOutbox: new Map(),
    messageTransmissions: new Map(),
    chatActivationRequests: new Map(),
    realtimeSubscriptions: new Map(),
    realtimeConnections: new Map(),
    realtimeReady: new Set(),
    realtimeRelinking: new Set(),
    accessVerification: new Map(),
    draftAccessPrimed: new Set(),
    initialized: false,
  };

  const elements = {
    shareModal: document.getElementById("shareChannelModal"),
    closeShare: document.getElementById("closeShareChannel"),
    chooseChat: document.getElementById("chooseInternalChat"),
    chooseMax: document.getElementById("chooseMaxChannel"),
    shareError: document.getElementById("shareChannelError"),
    chatModal: document.getElementById("orderChatModal"),
    closeChat: document.getElementById("closeOrderChat"),
    chatTitle: document.getElementById("orderChatTitle"),
    chatCustomer: document.getElementById("orderChatCustomer"),
    chatStatus: document.getElementById("orderChatStatus"),
    chatError: document.getElementById("orderChatError"),
    chatLoading: document.getElementById("orderChatLoading"),
    maxWarning: document.getElementById("orderChatMaxWarning"),
    maxBack: document.getElementById("orderChatMaxBack"),
    maxContinue: document.getElementById("orderChatMaxContinue"),
    chatMessages: document.getElementById("orderChatMessages"),
    chatComposer: document.getElementById("orderChatComposer"),
    chatInput: document.getElementById("orderChatInput"),
    chatAttachButton: document.getElementById("orderChatAttachButton"),
    chatFile: document.getElementById("orderChatFile"),
    chatFilePreview: document.getElementById("orderChatFilePreview"),
    chatFileName: document.getElementById("orderChatFileName"),
    removeChatFile: document.getElementById("removeOrderChatFile"),
    sendChat: document.getElementById("sendOrderChatMessage"),
    quota: document.getElementById("orderChatQuota"),
    restoreModal: document.getElementById("restoreOrderModal"),
    closeRestore: document.getElementById("closeRestoreOrder"),
    restoreId: document.getElementById("restoreOrderId"),
    restorePhone: document.getElementById("restoreOrderPhone"),
    restoreSubmit: document.getElementById("restoreOrderSubmit"),
    restoreError: document.getElementById("restoreOrderError"),
    pushModal: document.getElementById("chatPushPermissionModal"),
    closePush: document.getElementById("closeChatPushPermission"),
    enablePush: document.getElementById("enableChatPushPermission"),
    laterPush: document.getElementById("laterChatPushPermission"),
    pushError: document.getElementById("chatPushPermissionError"),
  };

  function randomRequestId(prefix = "req") {
    const random = window.crypto?.randomUUID?.()
      || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    return `${prefix}:${random}`;
  }

  function randomMessageId() {
    const random = window.crypto?.randomUUID?.()
      || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    return `msg_${random}`;
  }

  function normalizeOrderId(value) {
    const raw = String(value || "").trim().toUpperCase();
    if (/^\d{5,}$/.test(raw)) return `#${raw}`;
    if (/^#\d{5,}$/.test(raw) || /^T-\d{4}-\d{6}$/.test(raw)) return raw;
    return "";
  }

  function orderKey(orderId, seasonId = state.config?.seasonId || "") {
    return `${seasonId}|${normalizeOrderId(orderId)}`;
  }

  function realtimeBridge() {
    return window.tomatoRealtime || null;
  }

  function stopRealtimeSubscriptions() {
    window.tomatoOrderStatus?.closeAll();
    state.realtimeSubscriptions.forEach((unsubscribe) => {
      try { unsubscribe(); } catch (error) { /* best effort */ }
    });
    state.realtimeSubscriptions.clear();
    state.realtimeReady.clear();
  }

  function isRealtimePermissionError(error) {
    const code = String(error?.code || "").toLowerCase();
    const message = String(error?.message || "").toLowerCase();
    return code.includes("permission-denied")
      || code.includes("permission_denied")
      || message.includes("permission")
      || message.includes("insufficient permissions");
  }

  async function ensureRealtimeOrder(order, access, forceLink = false) {
    const bridge = realtimeBridge();
    if (!bridge || !state.config?.seasonId || !access?.chatToken) return false;

    const key = orderKey(order.orderId);
    const version = state.orderResetVersions.get(key) || 0;
    const connectionSeason = state.config.seasonId;
    const isCurrent = () => Boolean(findSavedOrder(order.orderId))
      && state.config?.seasonId === connectionSeason
      && (state.orderResetVersions.get(key) || 0) === version;
    if (!isCurrent()) return false;
    if (state.realtimeSubscriptions.has(key)) return true;
    const pendingConnection = state.realtimeConnections.get(key);
    if (pendingConnection) return pendingConnection;

    const connection = (async () => {

    // ВАЖНО: не доверяем сохранённому firebaseUid как доказательству membership.
    // Firestore membership мог отсутствовать, поэтому перед новой подпиской
    // делаем короткий idempotent link и используем seasonId, который вернул сервер.
    const linkResult = await bridge.linkOrder({
      apiUrl: chatApiUrl(),
      orderId: order.orderId,
      chatToken: access.chatToken,
      seasonId: connectionSeason,
      knownUid: access.firebaseUid || "",
      allowReuse: !forceLink && Boolean(state.accessVerification.get(key)?.verifiedAt &&
        Date.now() - state.accessVerification.get(key).verifiedAt <= 60000),
      forceLink,
    });

    if (!isCurrent()) return false;
    const context = await bridge.ready();
    if (!isCurrent()) return false;
    const firebaseUid = String(linkResult?.uid || context?.user?.uid || "");
    const linkedSeasonId = String(linkResult?.seasonId || state.config.seasonId || "");

    if (firebaseUid) {
      access = await putAccess(order.orderId, { firebaseUid });
      if (!isCurrent()) return false;
      if (
        state.current
        && normalizeOrderId(state.current.order?.orderId) === normalizeOrderId(order.orderId)
      ) {
        state.current.access = access;
      }
    }

    let unsubscribe = () => undefined;
    unsubscribe = await bridge.subscribeOrder({
      seasonId: linkedSeasonId,
      orderId: order.orderId,
      viewer: "client",
      onData: (incoming) => {
        if (!isCurrent()) return;
        const normalized = normalizeOrderId(order.orderId);
        const currentMemory =
          state.current && normalizeOrderId(state.current.order?.orderId) === normalized
            ? state.current.payload
            : null;
        const memory = currentMemory || state.chatCache.get(key)?.payload;
        let payload = mergeChatPayload(memory, incoming);
        payload.summary = suppressReadSummary(normalized, payload.summary);
        payload.summary = preserveNewerChatPreview(state.summaries.get(normalized), payload.summary);

        // Событие оплаты создаёт только авторизованный продавец. Оно содержит
        // уже подтверждённое Пультом значение, поэтому карточка меняется в том
        // же realtime-снимке, без ожидания резервного chat_summaries.
        applyRealtimePaymentStatus(normalized, incoming?.messages);
        applyTrustedChatOrderSnapshots(normalized, incoming?.messages);

        // Первый Firestore-снимок может быть старым. Но следующий документ от
        // Apps Script с более новым updatedAtIso создан уже после записи Sheets
        // и поэтому применяется сразу; chat_summaries остаётся страховкой.
        requestAuthoritativeStatusRefresh(
          normalized,
          incoming?.order,
          incoming?.summary,
        );

        // Перед любым render возвращаем статус/суммы из source of truth.
        payload = applyLatestKnownOrderStatus(payload, normalized);
        updateSavedOrderFromSnapshot(normalized, payload.order, linkedSeasonId);
        state.realtimeReady.add(key);
        state.pollFailures = 0;
        state.summaries.set(normalized, payload.summary);
        void cacheChat(normalized, payload);
        renderSavedOrdersSummary();
        if (document.getElementById("savedOrdersModal")?.style.display === "flex") {
          renderSavedOrdersList();
        }
        updateAppBadge();
        if (
          state.current
          && normalizeOrderId(state.current.order?.orderId) === normalized
          && !elements.chatModal.hidden
        ) {
          state.current.payload = payload;
          if (!state.pollTimer) startChatPolling();
          renderChatPayload(payload, false);
          if (Number(payload.summary?.unread || 0) > 0) {
            void markChatReadSnapshot(normalized, access.chatToken, payload);
          }
          setChatError("");
        }
      },
      onError: (error) => {
        if (!isCurrent()) { try { unsubscribe(); } catch {} return; }
        console.warn("Realtime-обновление чата отложено", error);
        state.realtimeReady.delete(key);
        const currentUnsubscribe = state.realtimeSubscriptions.get(key);
        if (currentUnsubscribe === unsubscribe) state.realtimeSubscriptions.delete(key);
        try { unsubscribe(); } catch (unsubscribeError) { /* best effort */ }

        // Если локально считали UID уже привязанным, а Firestore говорит
        // permission-denied, один раз перепривязываем заказ через Apps Script.
        if (isRealtimePermissionError(error) && !state.realtimeRelinking.has(key)) {
          state.realtimeRelinking.add(key);
          void putAccess(order.orderId, { firebaseUid: "" })
            .then((nextAccess) => ensureRealtimeOrder(order, nextAccess, true))
            .catch((relinkError) => {
              console.warn("Не удалось восстановить realtime-доступ", relinkError);
              if (
                state.current
                && normalizeOrderId(state.current.order?.orderId) === normalizeOrderId(order.orderId)
              ) {
                startChatPolling();
              }
            })
            .finally(() => state.realtimeRelinking.delete(key));
          return;
        }

        if (state.current && normalizeOrderId(state.current.order?.orderId) === normalizeOrderId(order.orderId)) {
          startChatPolling();
        }
      },
    });
    if (!isCurrent()) { try { unsubscribe(); } catch {} return false; }
    state.realtimeSubscriptions.set(key, unsubscribe);
    return true;
    })();
    state.realtimeConnections.set(key,connection);
    try {
      return await connection;
    } finally {
      if (state.realtimeConnections.get(key) === connection) {
        state.realtimeConnections.delete(key);
      }
    }
  }

  const CHAT_SEND_VERIFY_MAX_AGE_MS = 10000;

  function rememberChatAccessVerified(orderIdValue) {
    const key = orderKey(orderIdValue);
    const current = state.accessVerification.get(key) || {};
    const verifiedAt = Date.now();
    state.accessVerification.set(key, { ...current, verifiedAt, promise: null });
    return verifiedAt;
  }

  function verifyChatAccessForSend(orderIdValue, chatToken, force = false) {
    const orderId = normalizeOrderId(orderIdValue);
    if (!orderId || !chatToken) return Promise.reject(new Error("Нет доступа к чату."));
    const key = orderKey(orderId);
    const current = state.accessVerification.get(key) || {};
    if (current.promise) return current.promise;
    if (!force && current.verifiedAt && Date.now() - current.verifiedAt <= CHAT_SEND_VERIFY_MAX_AGE_MS) {
      return Promise.resolve(current.verifiedAt);
    }
    const promise = apiPost({
      action: "chat_verify_access",
      orderId,
      chatToken,
    }, 15000).then(() => rememberChatAccessVerified(orderId)).finally(() => {
      const latest = state.accessVerification.get(key) || {};
      if (latest.promise === promise) {
        state.accessVerification.set(key, { ...latest, promise: null });
      }
    });
    state.accessVerification.set(key, { ...current, promise });
    return promise;
  }

  function primeCurrentChatAccessVerification() {
    const current = state.current;
    const orderId = normalizeOrderId(current?.order?.orderId);
    const chatToken = current?.access?.chatToken || "";
    if (!orderId || !chatToken || elements.chatComposer.hidden) return;
    const key = orderKey(orderId);
    if (state.draftAccessPrimed.has(key)) return;
    state.draftAccessPrimed.add(key);
    void verifyChatAccessForSend(orderId, chatToken, true).catch((error) => {
      state.draftAccessPrimed.delete(key);
      if (error?.code === "ORDER_NOT_FOUND" && state.current === current) {
        current.sendBlocked = true;
        clearPendingFile();
        updateChatSendButton();
        setChatError("Заказ удалён из таблицы. Отправка недоступна.");
      }
    });
  }

  function findSavedOrder(orderId) {
    const normalized = normalizeOrderId(orderId);
    return savedOrders.find((order) => normalizeOrderId(order.orderId) === normalized) || null;
  }

  function updateSavedOrderFromSnapshot(orderIdValue, order, seasonId = "", confirmedPickup) {
    const saved = findSavedOrder(orderIdValue);
    if (!saved || !order) return false;

    const nextItems = Array.isArray(order.items)
      ? order.items.map((product) => ({
        id: product.id,
        title: product.title,
        price: Number(product.price) || 0,
        qty: Number(product.qty) || 0,
      }))
      : saved.items;
    const nextTotal = Number(order.total) || 0;
    const nextTotalItems = Number(order.itemCount) || 0;
    const nextName = typeof order.name === "string" && order.name.trim()
      ? order.name.trim() : saved.name;
    // Only a confirmed Sheets summary refreshes the pickup. Old chat snapshots
    // and status-only updates must not replace the customer's address.
    const nextPickup = typeof confirmedPickup === "string" && confirmedPickup.trim()
      ? confirmedPickup.trim() : saved.pickup;
    const paymentFields = ["status", "statusLabel", "prepayment", "debt", "issued"];
    const paymentChanged = paymentFields.some(field => order[field] != null && saved[field] !== order[field]);
    const changed =
      paymentChanged ||
      saved.name !== nextName ||
      saved.pickup !== nextPickup ||
      Number(saved.total) !== nextTotal ||
      Number(saved.totalItems) !== nextTotalItems ||
      JSON.stringify(saved.items || []) !== JSON.stringify(nextItems || []);

    saved.schemaVersion = 2;
    if (seasonId) saved.seasonId = seasonId;
    saved.name = nextName;
    if (saved.pickup !== nextPickup) saved.pickup = nextPickup;
    saved.total = nextTotal;
    saved.totalItems = nextTotalItems;
    saved.items = nextItems;
    paymentFields.forEach(field => { if (order[field] != null) saved[field] = order[field]; });
    if (changed) persistSavedOrders();
    return changed;
  }

  function openDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("INDEXED_DB_UNAVAILABLE"));
        return;
      }
      const request = indexedDB.open(CHAT_DB_NAME, CHAT_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("access")) db.createObjectStore("access", { keyPath: "key" });
        if (!db.objectStoreNames.contains("chats")) db.createObjectStore("chats", { keyPath: "key" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
        if (!db.objectStoreNames.contains("outbox")) {db.createObjectStore("outbox", {keyPath: "key"});}
        if (!db.objectStoreNames.contains("attachments")) db.createObjectStore("attachments", { keyPath: "key" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("INDEXED_DB_ERROR"));
    });
  }

  async function dbRequest(storeName, mode, operation) {
    const db = await openDb();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, mode);
        const store = transaction.objectStore(storeName);
        let request;
        try {
          request = operation(store);
        } catch (error) {
          reject(error);
          return;
        }
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("INDEXED_DB_ERROR"));
      });
    } finally {
      db.close();
    }
  }

  const dbGet = (store, key) => dbRequest(store, "readonly", (objectStore) => objectStore.get(key));
  const dbPut = (store, value) => dbRequest(store, "readwrite", (objectStore) => objectStore.put(value));
  const dbGetAll = (store) =>
  dbRequest(
    store,
    "readonly",
    (objectStore) => objectStore.getAll()
  );

const dbDelete = (store, key) =>
  dbRequest(
    store,
    "readwrite",
    (objectStore) => objectStore.delete(key)
  );

  async function clearChatDatabase() {
    state.memoryOutbox.clear();
    const db = await openDb();
    try {
      await Promise.all(["access", "chats", "meta", "outbox", "attachments"].map((storeName) => new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readwrite");
        const request = transaction.objectStore(storeName).clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      })));
    } finally {
      db.close();
    }
  }

  async function apiPost(body, timeout = 20000) {
    const result = await fetchJsonWithTimeout(chatApiUrl(), {
      method: "POST",
      body: JSON.stringify(body),
      cache: "no-store",
    }, timeout);
    if (!result || result.success !== true) {
      const error = new Error(result?.message || "Чат временно недоступен");
      error.code = result?.error || "CHAT_ERROR";
      throw error;
    }
    return result;
  }

  async function fetchChatConfig() {
    const result = await fetchJsonWithTimeout(`${chatApiUrl()}&action=config`, {
      cache: "no-store",
    }, 12000);
    if (!result || result.success !== true || !result.seasonId) {
      throw new Error("Не удалось получить сезон чата");
    }
    localStorage.setItem(CHAT_CONFIG_KEY, JSON.stringify(result));
    return result;
  }

  function readCachedConfig() {
    try {
      const cached = JSON.parse(localStorage.getItem(CHAT_CONFIG_KEY) || "null");
      return cached && cached.seasonId ? cached : null;
    } catch {
      return null;
    }
  }

  async function getAccess(orderId) {
    const key = orderKey(orderId);
    const version = state.orderResetVersions?.get(key) || 0;
    await state.orderResetPromises?.get(key);
    if (version !== (state.orderResetVersions?.get(key) || 0)) return null;
    try {
      const value = state.access.get(key) || await dbGet("access", key);
      if (version !== (state.orderResetVersions?.get(key) || 0)) return null;
      if (value) {
        const phone = String(findSavedOrder(orderId)?.phone || "").replace(/\D/g, "");
        const cached = value.phone ? null
          : state.chatCache.get(key)?.payload || (await dbGet("chats", key))?.payload;
        if (version !== (state.orderResetVersions?.get(key) || 0)) return null;
        const cachedPhone = String(value.phone || cached?.order?.phone || "").replace(/\D/g, "");
        if (phone && cachedPhone && phone !== cachedPhone) {
          state.access.delete(key);
          state.chatCache.delete(key);
          state.summaries.delete(normalizeOrderId(orderId));
          return null;
        }
      }
      if (value) state.access.set(key, value);
      return value || null;
    } catch (error) {
      console.warn("Не удалось прочитать доступ к чату", error);
      return null;
    }
  }

  async function putAccess(orderId, fields) {
    const key = orderKey(orderId);
    await state.orderResetPromises?.get(key);
    const current = state.access.get(key) || await getAccess(orderId) || { key, orderId: normalizeOrderId(orderId) };
    const next = { ...current, ...fields, key, seasonId: state.config?.seasonId || current.seasonId || "" };
    state.access.set(key, next);
    try { await dbPut("access", next); }
    catch (error) { console.warn("Не удалось сохранить доступ к чату", error); }
    return next;
  }

  function chatPushSupported() {
    return Boolean(
      window.isSecureContext
      && "serviceWorker" in navigator
      && "PushManager" in window
      && "Notification" in window
    );
  }

  function base64UrlBytes(value) {
    const padding = "=".repeat((4 - value.length % 4) % 4);
    const binary = atob((value + padding).replaceAll("-", "+").replaceAll("_", "/"));
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  }

  async function relayPushRequest(body, timeout = 30000) {
    const action = String(body?.action || "");
    const route = action === "pushConfig" ? "config"
      : action === "pushSubscribe" ? "subscribe" : "";
    if (!route) throw new Error("Некорректный запрос уведомлений.");
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), timeout);
    try {
      const { action: _action, ...payload } = body;
      const response = await fetch(`${CUSTOMER_PUSH_API_BASE}/${route}`, {
        method: route === "config" ? "GET" : "POST",
        headers: route === "config" ? undefined : { "Content-Type": "application/json" },
        body: route === "config" ? undefined : JSON.stringify(payload),
        cache: "no-store",
        signal: controller.signal,
      });
      const result = await response.json().catch(() => null);
      const accepted = route === "config"
        ? Boolean(result?.publicKey)
        : result?.success === true;
      if (!response.ok || !accepted) {
        const error = new Error("Сервис уведомлений временно недоступен.");
        error.code = result?.error || "PUSH_RELAY_UNAVAILABLE";
        error.httpStatus = response.status;
        throw error;
      }
      return result;
    } catch (error) {
      if (error?.name === "AbortError") {
        const timeoutError = new Error("Сервис уведомлений отвечает слишком долго.");
        timeoutError.code = "REQUEST_TIMEOUT";
        throw timeoutError;
      }
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  async function getChatPushSubscription() {
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (subscription) return subscription;
    const payload = await relayPushRequest({ action: "pushConfig" }, 20000);
    if (!payload.publicKey) throw new Error("Сервис уведомлений не настроен.");
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlBytes(payload.publicKey),
    });
    return subscription;
  }

  async function saveChatPushSubscription(subscription, access) {
    const orderId = normalizeOrderId(access?.orderId);
    if (!orderId || !access?.chatToken) return false;
    await relayPushRequest({
      action: "pushSubscribe",
      orderId,
      chatToken: access.chatToken,
      subscription: subscription.toJSON(),
    });
    return true;
  }

  function chatPushAccessEligible(access) {
    return Boolean(access?.chatToken) && (
      access?.chatCreated === true || access?.contactChannel !== "max"
    );
  }

  async function syncChatPushSubscriptions(preferredAccess = null) {
    if (!chatPushSupported() || Notification.permission !== "granted") return false;
    const preferredOrderId = normalizeOrderId(preferredAccess?.orderId);
    if (chatPushAccessEligible(preferredAccess) && preferredOrderId) {
      state.pushPendingAccess.set(preferredOrderId, preferredAccess);
    }
    if (state.pushSyncPromise) return state.pushSyncPromise;

    state.pushSyncPromise = (async () => {
      const subscription = await getChatPushSubscription();
      const endpoint = String(subscription?.endpoint || subscription?.toJSON?.().endpoint || "");
      const refreshAfterMs = 6 * 60 * 60 * 1000;

      do {
        const queued = [...state.pushPendingAccess.values()];
        state.pushPendingAccess.clear();
        const rows = await dbGetAll("access").catch(() => []);
        const unique = new Map();
        [...queued, ...rows].forEach((access) => {
          const orderId = normalizeOrderId(access?.orderId);
          if (
            chatPushAccessEligible(access)
            && access.seasonId === state.config?.seasonId
            && orderId
          ) {
            // Keep the freshly supplied access for the currently opened chat.
            if (!unique.has(orderId)) unique.set(orderId, access);
          }
        });

        for (const [orderId, access] of unique) {
          const successKey = `${orderId}:${endpoint}`;
          const successAt = Number(state.pushSyncSuccessAt.get(successKey) || 0);
          if (Date.now() - successAt < refreshAfterMs) continue;
          const deniedAt = Number(state.pushSyncDeniedAt.get(successKey) || 0);
          if (Date.now() - deniedAt < 60 * 60 * 1000) continue;
          try {
            await saveChatPushSubscription(subscription, access);
            state.pushSyncSuccessAt.set(successKey, Date.now());
            state.pushSyncDeniedAt.delete(successKey);
          } catch (error) {
            // One expired token from an older saved order must not prevent
            // notifications for the current valid order.
            if (error?.code === "CHAT_ACCESS_DENIED") {
              state.pushSyncDeniedAt.set(successKey, Date.now());
              continue;
            }
            // A temporary failure for one saved order must not cancel the
            // remaining valid subscriptions. It has no success timestamp and
            // will be retried on the next normal sync.
            console.warn(`Push-подписка заказа ${orderId} отложена`, error);
            continue;
          }
        }
      } while (state.pushPendingAccess.size > 0);

      return true;
    })().finally(() => {
      state.pushSyncPromise = null;
    });

    return state.pushSyncPromise;
  }

  function pushPromptSnoozed() {
    return Number(localStorage.getItem(CHAT_PUSH_SNOOZE_KEY) || 0) > Date.now();
  }

  function dismissChatPushPrompt(snooze = true) {
    if (snooze) localStorage.setItem(CHAT_PUSH_SNOOZE_KEY, String(Date.now() + CHAT_PUSH_SNOOZE_MS));
    setInlineError(elements.pushError, "");
    hideOverlay(elements.pushModal);
  }

  function scheduleChatPushPrompt(access) {
    if (!chatPushSupported() || !chatPushAccessEligible(access)) return;
    if (Notification.permission === "granted") {
      void syncChatPushSubscriptions(access).catch((error) => console.warn("Не удалось обновить Push-подписку", error));
      return;
    }
    if (Notification.permission === "denied" || pushPromptSnoozed()) return;
    if (state.pushPromptTimer) clearTimeout(state.pushPromptTimer);
    const revealDelay = state.current?.sellerRevealAt
      ? Math.max(900, state.current.sellerRevealAt - Date.now() + 900)
      : 900;
    const orderId = normalizeOrderId(access.orderId);
    state.pushPromptTimer = window.setTimeout(() => {
      state.pushPromptTimer = 0;
      if (
        Notification.permission === "default"
        && state.current
        && normalizeOrderId(state.current.order?.orderId) === orderId
      ) showOverlay(elements.pushModal);
    }, revealDelay);
  }

  async function enableChatPushNotifications() {
    if (!chatPushSupported()) {
      setInlineError(elements.pushError, "Уведомления не поддерживаются на этом устройстве.");
      return;
    }
    elements.enablePush.disabled = true;
    elements.enablePush.textContent = "Включаем…";
    setInlineError(elements.pushError, "");
    try {
      const permission = Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
      if (permission === "denied") {
        setInlineError(elements.pushError, "Уведомления запрещены. Разрешить их можно в настройках браузера.");
        return;
      }
      if (permission !== "granted") return;
      await syncChatPushSubscriptions(state.current?.access || null);
      localStorage.removeItem(CHAT_PUSH_SNOOZE_KEY);
      dismissChatPushPrompt(false);
      showToast("Уведомления включены");
    } catch (error) {
      setInlineError(elements.pushError, error.message || "Не удалось включить уведомления.");
    } finally {
      elements.enablePush.disabled = false;
      elements.enablePush.textContent = "Включить уведомления";
    }
  }

  async function cacheChat(orderId, payload) {
    const normalized = normalizeOrderId(orderId);
    const key = orderKey(normalized);
    const version = state.orderResetVersions?.get(key) || 0;
    await state.orderResetPromises?.get(key);
    if (version !== (state.orderResetVersions?.get(key) || 0) || !findSavedOrder(normalized)) return false;
    const currentEntry = state.chatCache.get(key) || {};
    if (payload && typeof currentEntry.payload?.historyCursor === "string") {
      // A late UI/summary snapshot must not carry a cursor past messages
      // absent from its own cache. Falling back to a full archive is safe.
      const retained = new Set((payload.messages || []).map(chatMessageKey));
      const coversPrevious = (currentEntry.payload.messages || []).filter(m => !m.delivery && !m.awaitingServerEcho)
        .every(m => retained.has(chatMessageKey(m)));
      if (!coversPrevious) payload = { ...payload, historyCursor: "" };
      else if (typeof payload.historyCursor !== "string") payload = { ...payload, historyCursor: currentEntry.payload.historyCursor };
    }
    state.chatCache.set(key, {
      ...currentEntry,
      payload,
      updatedAt: Date.now(),
    });
    try {
      await dbPut("chats", {
        key,
        seasonId: state.config?.seasonId || "",
        orderId: normalized,
        payload: stripChatCacheBinary(payload),
        cachedAt: Date.now(),
      });
      return true;
    } catch (error) {
      console.warn("Не удалось сохранить локальную копию чата", error);
      return false;
    }
  }

  async function readCachedChat(orderId) {
    const key = orderKey(orderId);
    const version = state.orderResetVersions?.get(key) || 0;
    await state.orderResetPromises?.get(key);
    if (version !== (state.orderResetVersions?.get(key) || 0)) return null;
    const matchesOwner = (payload) => {
      const phone = String(findSavedOrder(orderId)?.phone || "").replace(/\D/g, "");
      const cachedPhone = String(payload?.order?.phone || "").replace(/\D/g, "");
      return !phone || !cachedPhone || phone === cachedPhone;
    };
    const memory = state.chatCache.get(key)?.payload;
    if (memory && matchesOwner(memory)) return memory;
    try {
      const row = await dbGet("chats", key);
      if (version !== (state.orderResetVersions?.get(key) || 0)) return null;
      if (row?.payload && !matchesOwner(row.payload)) {
        state.chatCache.delete(key);
        state.summaries.delete(normalizeOrderId(orderId));
        return null;
      }
      if (row?.payload) {
        state.chatCache.set(key, {
          payload: row.payload,
          updatedAt: Number(row.cachedAt) || 0,
          request: null,
        });
      }
      return row?.payload || null;
    } catch {
      return null;
    }
  }

  function stripChatCacheBinary(payload) {
    if (!payload || !Array.isArray(payload.messages)) return payload;
    return {
      ...payload,
      messages: payload.messages.map((message) => ({
        ...message,
        retryRequest: undefined,
        attachment: message.attachment
          ? { ...message.attachment, localBase64: undefined }
          : message.attachment,
      })),
    };
  }

  function chatMessageKey(message) {
    const clientMessageId = String(
      message?.clientMessageId || message?.localRequestId || "",
    ).trim();
    if (clientMessageId) return `client:${clientMessageId}`;
    const messageId = String(message?.messageId || "").trim();
    if (messageId) return `id:${messageId}`;
    const attachment = message?.attachment || {};
    return `fallback:${[
      message?.createdAt || "",
      message?.sender || "",
      message?.type || "",
      message?.text || "",
      message?.attachmentId || attachment.attachmentId || "",
      attachment.fileName || "",
    ].join("|")}`;
  }

  function paymentStatusEventKey(message) {
    if (message?.sender !== "system" || message?.type !== "system") return "";
    const text = String(message?.text || "").replace(/\s+/g, " ").trim();
    const match = text.match(/оплата заказа\s+(#?[A-ZА-Я0-9._:-]+)\s+(подтверждена|отменена)/i);
    if (!match) return "";
    return `${match[1].replace(/^#/, "").toUpperCase()}|${match[2].toLowerCase()}`;
  }

  function dedupePaymentStatusEvents(messages) {
    let previousPaymentEvent = "";
    return messages.filter((message) => {
      const event = paymentStatusEventKey(message);
      if (!event) {
        // Дедуплицируем только действительно соседние одинаковые события.
        // После изменения заказа/доплаты новое подтверждение оплаты — это
        // отдельное законное событие, даже если текст совпадает с прежним.
        previousPaymentEvent = "";
        return true;
      }
      if (event === previousPaymentEvent) return false;
      previousPaymentEvent = event;
      return true;
    });
  }

  function chatMessageSignature(message) {
    const attachment = message?.attachment || {};
    return JSON.stringify([
      chatMessageKey(message),
      message?.sender || "",
      message?.type || "",
      message?.text || "",
      message?.createdAt || "",
      message?.delivery || "",
      Boolean(message?.awaitingServerEcho),
      message?.localRequestId || "",
      attachment.attachmentId || "",
      attachment.mime || "",
      attachment.fileName || "",
      Number(attachment.sizeBytes) || 0,
      Boolean(attachment.localBase64),
      JSON.stringify(message?.snapshot || null),
    ]);
  }

  function suppressReadSummary(orderId, summary) {
    if (!summary) return summary;
    const readState = state.readStates.get(normalizeOrderId(orderId));
    if (!readState) return summary;
    const floor = Date.parse(readState.lastAt || "") || 0;
    const incoming = Date.parse(summary.lastAt || "") || 0;
    return incoming <= floor ? { ...summary, unread: 0 } : summary;
  }

  function rememberDurableReadFloor(orderIdValue, summary) {
    if (!summary || Number(summary.unread || 0) !== 0 || !summary.lastAt) return;
    const orderId = normalizeOrderId(orderIdValue);
    const previous = state.readStates.get(orderId) || {};
    const previousAt = Date.parse(previous.lastAt || "") || 0;
    const nextAt = Date.parse(summary.lastAt || "") || 0;
    if (nextAt > previousAt) {
      state.readStates.set(orderId, { ...previous, lastAt: summary.lastAt });
    }
  }

  // Статус заказа в Каталоге берём только из Apps Script / Google Sheets.
  // Firestore остаётся realtime-транспортом сообщений и сигналом "заказ изменился".
  const AUTHORITATIVE_ORDER_FIELDS = [
    "status",
    "statusLabel",
    "prepayment",
    "debt",
    "total",
    "issued",
  ];

  function rememberAuthoritativeOrderState(orderIdValue, order = null, summary = null, sourceVersion = Date.now()) {
    const orderId = normalizeOrderId(
      orderIdValue || order?.orderId || summary?.orderId,
    );
    if (!orderId) return null;

    const version = Number(sourceVersion) || Date.now();
    const previousVersion = state.authoritativeOrderVersions.get(orderId) || 0;
    if (version < previousVersion) return state.authoritativeOrders.get(orderId) || null;

    const previous = state.authoritativeOrders.get(orderId) || {};
    const next = { ...previous };
    const sources = [summary || {}, order || {}];

    AUTHORITATIVE_ORDER_FIELDS.forEach((field) => {
      for (const source of sources) {
        if (
          Object.prototype.hasOwnProperty.call(source, field)
          && source[field] !== undefined
          && source[field] !== null
        ) {
          next[field] = source[field];
          break;
        }
      }
    });

    if (next.status === "issued") next.issued = true;
    else if (next.status) next.issued = false;

    state.authoritativeOrders.set(orderId, next);
    state.authoritativeOrderVersions.set(orderId, version);
    return next;
  }

  function applyLatestKnownOrderStatus(payload, orderIdValue) {
    if (!payload) return payload;
    const orderId = normalizeOrderId(
      orderIdValue || payload.order?.orderId || payload.summary?.orderId,
    );
    const latest = state.authoritativeOrders.get(orderId);
    if (!latest) return payload;

    const patch = {};
    AUTHORITATIVE_ORDER_FIELDS.forEach((field) => {
      if (
        Object.prototype.hasOwnProperty.call(latest, field)
        && latest[field] !== undefined
        && latest[field] !== null
      ) {
        patch[field] = latest[field];
      }
    });

    return {
      ...payload,
      order: payload.order ? { ...payload.order, ...patch } : payload.order,
      summary: payload.summary ? { ...payload.summary, ...patch } : { ...latest },
    };
  }

  function applyRealtimePaymentStatus(orderIdValue, messages) {
    const orderId = normalizeOrderId(orderIdValue);
    if (!orderId || !Array.isArray(messages)) return;
    const payment = [...messages].reverse().find((message) => (
      message?.eventKind === "payment_status"
      && message?.source === "pult_payment"
      && ["paid", "unpaid"].includes(message?.paymentStatus)
    ));
    if (!payment) return;
    const current = state.authoritativeOrders.get(orderId) || {};
    const total = Math.max(Number(payment.total) || Number(current.total) || 0, 0);
    const paidAmount = payment.paymentStatus === "paid"
      ? Math.max(Number(payment.paidAmount) || total, 0)
      : 0;
    const patch = {
      status: payment.paymentStatus,
      statusLabel: payment.paymentStatus === "paid" ? "Оплачено" : "Не оплачено",
      prepayment: paidAmount,
      debt: Math.max(total - paidAmount, 0),
      total,
      issued: false,
    };
    rememberAuthoritativeOrderState(
      orderId,
      patch,
      patch,
      Date.parse(payment.createdAt || "") || Date.now(),
    );
  }

  function applyTrustedChatOrderSnapshots(orderIdValue, messages) {
    const orderId = normalizeOrderId(orderIdValue);
    if (!orderId || !Array.isArray(messages)) return;

    // После ручного изменения заказа Apps Script добавляет карточку, а после
    // оплаты — системное сообщение с тем же подтверждённым Sheets-снимком.
    // Оба варианта должны обновить шапку вместе с сообщением, даже если общий
    // запрос каталога или Firestore временно недоступны.
    messages
      .filter((message) => (
        message?.sender === "system"
        && (message?.type === "order_card" || message?.type === "system")
        && message?.snapshot
        && ["unpaid", "debt", "paid", "issued"].includes(String(message.snapshot.status || ""))
      ))
      .sort((left, right) => (
        (Date.parse(left?.createdAt || "") || 0)
        - (Date.parse(right?.createdAt || "") || 0)
      ))
      .forEach((message) => {
        const snapshot = message.snapshot;
        rememberAuthoritativeOrderState(
          orderId,
          snapshot,
          snapshot,
          Date.parse(message.createdAt || "") || Date.now(),
        );
      });
  }

  function preserveNewerChatPreview(previous, incoming) {
    if (!incoming) return incoming;
    const previousAt = Date.parse(previous?.lastAt || "") || 0;
    const incomingAt = Date.parse(incoming.lastAt || "") || 0;
    if (previousAt <= incomingAt) return incoming;
    return {
      ...incoming,
      lastMessage: previous.lastMessage,
      lastAt: previous.lastAt,
      chatCreated: Boolean(previous.chatCreated || incoming.chatCreated),
      isActive: Boolean(previous.isActive || incoming.isActive),
    };
  }

  function commitChatSummary(orderIdValue, payload) {
    const orderId = normalizeOrderId(orderIdValue);
    if (!orderId || !payload?.summary) return;

    const previous = state.summaries.get(orderId) || {};
    const incoming = suppressReadSummary(orderId, payload.summary);
    const next = { ...previous, ...preserveNewerChatPreview(previous, incoming) };

    const corrected = applyLatestKnownOrderStatus({ summary: next }, orderId);
    state.summaries.set(orderId, corrected.summary);
    payload.summary = corrected.summary;
    updateAppBadge();
    renderSavedOrdersSummary();
    if (document.getElementById("savedOrdersModal")?.style.display === "flex") {
      renderSavedOrdersList();
    }
  }

  function orderStatusSignature(source) {
    if (!source) return "";
    return JSON.stringify([
      source.status ?? "",
      source.statusLabel ?? "",
      Number(source.prepayment) || 0,
      Number(source.debt) || 0,
      Number(source.total) || 0,
      Boolean(source.issued),
    ]);
  }

  function requestAuthoritativeStatusRefresh(orderIdValue, firestoreOrder, firestoreSummary) {
    const orderId = normalizeOrderId(orderIdValue);
    const authoritative = state.authoritativeOrders.get(orderId);
    if (!orderId) return;

    const firestoreState = {
      ...(firestoreOrder || {}),
      ...(firestoreSummary || {}),
    };

    // Apps Script зеркалирует документ заказа только после записи и flush в
    // Google Sheets. Первый снимок устанавливает baseline; следующий документ
    // с более новым updatedAtIso уже является подтверждённым изменением и может
    // применяться сразу, даже если резервный chat_summaries временно недоступен.
    const firestoreVersion = Date.parse(
      firestoreState.sourceUpdatedAt || firestoreState.updatedAt || "",
    ) || 0;
    const previousFirestoreVersion = state.firestoreStatusVersions.get(orderId) || 0;
    const confirmedRealtimeChange = String(firestoreState.source || "") === "appscript"
      && firestoreState.realtimeFromCache !== true
      && firestoreVersion > 0;
    if (confirmedRealtimeChange) {
      // Message/read-state callbacks can replay the same order document.
      // A replay must not discard the pending Sheets batch for all cards.
      // Cached snapshots do not consume the first server confirmation.
      if (firestoreVersion <= previousFirestoreVersion) return;
      state.firestoreStatusVersions.set(orderId, firestoreVersion);
      // Этот документ записан Apps Script уже после SpreadsheetApp.flush().
      // Применяем его сразу; медленный chat_summaries остаётся только резервом.
      state.summaryRefreshSequence += 1;
      rememberAuthoritativeOrderState(orderId, firestoreOrder, firestoreSummary, firestoreVersion);
      state.firestoreStatusSignals.delete(orderId);
      return;
    }

    if (!authoritative) return;

    const firestoreSignature = orderStatusSignature(firestoreState);
    if (orderStatusSignature(authoritative) === firestoreSignature) {
      state.firestoreStatusSignals.delete(orderId);
      return;
    }

    if (state.firestoreStatusSignals.get(orderId) === firestoreSignature) return;
    state.firestoreStatusSignals.set(orderId, firestoreSignature);

    // Любой уже выполняющийся chat_summaries был запущен до этого сигнала и
    // больше не имеет права перезаписать новое состояние старым ответом.
    state.summaryRefreshSequence += 1;
    state.statusRefreshQueued = true;

    // Firestore сказал, что состояние отличается. Само значение ему не доверяем:
    // один раз перечитываем source of truth через Apps Script.
    if (state.statusRefreshTimer || state.statusRefreshPromise) return;

    const scheduleRefresh = () => {
      if (state.statusRefreshTimer || state.statusRefreshPromise || !state.statusRefreshQueued) return;
      state.statusRefreshTimer = window.setTimeout(() => {
      state.statusRefreshTimer = 0;
      state.statusRefreshQueued = false;
      const request = refreshChatSummaries()
        .catch((error) => {
          console.warn("Не удалось сверить статус заказа с таблицей", error);
        })
        .finally(() => {
          if (state.statusRefreshPromise === request) {
            state.statusRefreshPromise = null;
          }
          scheduleRefresh();
        });
      state.statusRefreshPromise = request;
      }, 250);
    };
    scheduleRefresh();
  }

  function clearUnreadLocally(orderId, payload = null) {
    const normalized = normalizeOrderId(orderId);
    const currentSummary = payload?.summary || state.summaries.get(normalized) || null;
    const previousState = state.readStates.get(normalized) || {};
    state.readStates.set(normalized, {
      ...previousState,
      lastAt: currentSummary?.lastAt || previousState.lastAt || "",
    });
    if (currentSummary) {
      const cleared = { ...currentSummary, unread: 0 };
      state.summaries.set(normalized, cleared);
      if (payload?.summary) payload.summary = cleared;
    }
    updateAppBadge();
    renderSavedOrdersSummary();
    if (payload) void cacheChat(normalized, payload);
  }

  function outboxKey(orderId, requestId) {
  return `${orderKey(orderId)}|${requestId}`;
}

async function saveOutboxRequest(
  request,
  createdAt
) {
  const orderId =
    normalizeOrderId(request.orderId);

  // Токен отдельно уже хранится в access.
  // В outbox его дублировать не нужно.
  const storedRequest = {
    action: "chat_send",
    orderId,
    requestId: request.requestId,
    clientMessageId: request.clientMessageId || request.requestId,
    text: request.text || "",
    attachment: request.attachment || null,
  };

  const row = {
    key: outboxKey(
      orderId,
      request.requestId
    ),

    seasonId:
      state.config?.seasonId || "",

    orderId,
    requestId: request.requestId,
    createdAt:
      createdAt ||
      new Date().toISOString(),

    request: storedRequest,
  };
  try {
    await dbPut("outbox",row);
  } catch (error) {
    // Private mode and storage pressure can disable IndexedDB. Keep a
    // session-level outbox so an otherwise healthy network can still send.
    console.warn("IndexedDB outbox недоступен, используем память",error);
    state.memoryOutbox.set(row.key,row);
  }
}

async function readOutboxForOrder(orderId) {
  const normalized =
    normalizeOrderId(orderId);

  const seasonId =
    state.config?.seasonId || "";

  let rows = [];
  try {
    rows = await dbGetAll("outbox");
  } catch (error) {
    console.warn("IndexedDB outbox недоступен при чтении",error);
  }
  const merged = new Map();
  rows.forEach((row) => merged.set(row.key,row));
  state.memoryOutbox.forEach((row,key) => merged.set(key,row));

  return Array.from(merged.values())
    .filter(
      (row) =>
        row.orderId === normalized &&
        row.seasonId === seasonId
    )
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() -
        new Date(b.createdAt).getTime()
    );
}

async function removeOutboxRequest(
  orderId,
  requestId
) {
  const key = outboxKey(orderId,requestId);
  state.memoryOutbox.delete(key);
  try {
    await dbDelete("outbox",key);
  } catch (error) {
    console.warn("IndexedDB outbox недоступен при очистке",error);
  }
}

  function lastServerMessageId(payload) {
    if (payload?.localPending) return "";
    const messages = Array.isArray(payload?.messages) ? payload.messages : [];
    for (let index = messages.length - 1; index >= 0; index--) {
      const message = messages[index];
      // ACK от sendText/chat_send ещё не означает, что chat_history/onSnapshot
      // уже успели вернуть это сообщение. Не используем такой локальный ACK
      // как серверный cursor, иначе можно запросить историю «после» записи,
      // которой в отстающем источнике пока ещё нет.
      if (
        message?.messageId
        && !message?.delivery
        && !message?.awaitingServerEcho
      ) return message.messageId;
    }
    return "";
  }

  function reconcileOptimisticMessages(messages) {
    // Reconciliation is based only on stable IDs. Equal text and nearby
    // timestamps are valid user actions and must never be collapsed.
    return [...messages];
  }

  function withoutPreActivationPaymentStatuses(messages) {
    const firstClientIndex = messages.findIndex((message) => message.sender === "client");
    return messages.filter((message, index) => !(
      message.eventKind === "payment_status"
      && message.source === "pult_payment"
      && (firstClientIndex < 0 || index < firstClientIndex)
    ));
  }

  function mergeChatPayload(cached, incoming) {
    if (!cached?.messages?.length) {
      return {
        ...incoming,
        messagesMode: "full",
        messages: Array.isArray(incoming?.messages) ? incoming.messages : [],
      };
    }

    const incomingMessages = Array.isArray(incoming?.messages) ? incoming.messages : [];
    const confirmedInitial = cached.localPending === true
      && incoming?.messagesMode !== "delta"
      && incomingMessages.some((message) => /^auto_(?:client|order|seller|payment)_/.test(String(message.messageId || "")));
    const cachedMessages = (Array.isArray(cached.messages) ? cached.messages : []).filter((message) => (
      !confirmedInitial || !/^auto_(?:client|order|seller|payment)_/.test(String(message.messageId || ""))
    ));
    const localImages = new Map(cachedMessages.flatMap((message) => (
      message.attachment?.localBase64
        ? [[chatMessageKey(message), message.attachment.localBase64]]
        : []
    )));
    const preserveLocalState = (message, previous) => {
      const localBase64 = previous?.attachment?.localBase64 || localImages.get(chatMessageKey(message));
      const confirmed = Boolean(
        message?.messageId &&
        !String(message.messageId).startsWith("pending_") &&
        !message.delivery
      );
      // Если предыдущая версия была локальным ACK, а теперь тот же stable ID
      // пришёл из history/realtime без awaitingServerEcho — серверное эхо получено.
      const serverEchoArrived = Boolean(
        previous?.awaitingServerEcho &&
        !message?.awaitingServerEcho
      );
      return {
        ...previous,
        ...message,
        clientMessageId: message.clientMessageId || previous?.clientMessageId || previous?.localRequestId,
        localRequestId: message.clientMessageId || previous?.localRequestId,
        delivery: confirmed ? undefined : (message.delivery ?? previous?.delivery),
        retryRequest: confirmed ? undefined : (message.retryRequest ?? previous?.retryRequest),
        awaitingServerEcho: serverEchoArrived
          ? undefined
          : (message.awaitingServerEcho ?? previous?.awaitingServerEcho),
        attachment: message.attachment
          ? { ...previous?.attachment, ...message.attachment, ...(localBase64 ? { localBase64 } : {}) }
          : message.attachment,
      };
    };
    const merged = new Map();
    const positions = new Map();
    let position = 0;
    const put = (message) => {
      const key = chatMessageKey(message);
      const previous = merged.get(key);
      if (!positions.has(key)) positions.set(key, position++);
      merged.set(key, preserveLocalState(message, previous));
    };

    if (incoming?.messagesMode !== "delta") {
      // История чата append-only. Отстающий полный ответ Apps Script не должен
      // стирать сообщение, которое уже пришло через Firebase.
      cachedMessages.forEach(put);
      incomingMessages.forEach(put);
    } else {
      cachedMessages.forEach(put);
      incomingMessages.forEach(put);
    }

    const messages = dedupePaymentStatusEvents(reconcileOptimisticMessages(Array.from(merged.values()).sort((left, right) => {
      const leftTime = new Date(left.createdAt || 0).getTime();
      const rightTime = new Date(right.createdAt || 0).getTime();
      const safeLeft = Number.isFinite(leftTime) ? leftTime : 0;
      const safeRight = Number.isFinite(rightTime) ? rightTime : 0;
      return safeLeft - safeRight
        || positions.get(chatMessageKey(left)) - positions.get(chatMessageKey(right));
    })));
    const visibleMessages = withoutPreActivationPaymentStatuses(messages);

    return {
      ...cached,
      ...incoming,
      localPending: confirmedInitial ? false : Boolean(incoming?.localPending ?? cached.localPending),
      order: incoming?.order || cached.order,
      summary: incoming?.summary || cached.summary,
      messagesMode: "full",
      messages: visibleMessages,
    };
  }

  async function refreshChatCache(orderId, suppliedAccess = null) {
    const normalized = normalizeOrderId(orderId);
    const key = orderKey(normalized);
    const version = state.orderResetVersions?.get(key) || 0;
    let entry = state.chatCache.get(key);
    if (entry?.request) return entry.request;
    const request = (async () => {
      const order = findSavedOrder(normalized);
      if (!order) throw new Error("Сохранённый заказ не найден.");
      const access = suppliedAccess || await getAccess(normalized);
      if (!access?.chatToken) throw new Error("Чат ещё не создан.");
      const cached = entry?.payload || await readCachedChat(normalized);
      if (version !== (state.orderResetVersions?.get(key) || 0)) return null;
      const usedActivationPayload = Boolean(access.initialPayload);
      const previousCursor = String(cached?.historyCursor || "");
      const incoming = await fetchChatHistory(order, access, previousCursor);
      const confirmedCursor = usedActivationPayload ? previousCursor :
        (typeof incoming?.historyCursor === "string" ? incoming.historyCursor :
          (lastServerMessageId(incoming) || (incoming?.messagesMode === "delta" ? previousCursor : "")));
      if (version !== (state.orderResetVersions?.get(key) || 0)) return null;
      state.chatHistoryCheckedAt?.set(key, Date.now());

      // Системная order_card создаётся Apps Script из свежего Sheets-снимка.
      // Применяем её вместе с delta-историей, чтобы карточка сохранённого заказа
      // не оставалась «ОПЛАЧЕНО», когда в чате уже видна требуемая доплата.
      applyRealtimePaymentStatus(normalized, incoming?.messages);
      applyTrustedChatOrderSnapshots(normalized, incoming?.messages);

      const latest = state.chatCache.get(key)?.payload || await readCachedChat(normalized) || cached;
      if (version !== (state.orderResetVersions?.get(key) || 0)) return null;
      let payload = mergeChatPayload(latest, incoming);
      payload.historyCursor = confirmedCursor;
      payload.summary = suppressReadSummary(normalized, payload.summary);
      payload = applyLatestKnownOrderStatus(payload, normalized);
      commitChatSummary(normalized, payload);
      access.initialPayload = null;
      await cacheChat(normalized, payload);
      return version === (state.orderResetVersions?.get(key) || 0) ? payload : null;
    })();
    entry = entry || { payload: null, updatedAt: 0 };
    entry.request = request;
    state.chatCache.set(key, entry);
    try {
      return await request;
    } finally {
      const currentEntry = state.chatCache.get(key);
      if (currentEntry?.request === request) currentEntry.request = null;
    }
  }

  async function showRefreshedChatIfOpen(orderId, payload, scrollToEnd = false) {
    if (
      !payload || !state.current
      || normalizeOrderId(state.current.order?.orderId) !== normalizeOrderId(orderId)
      || elements.chatModal.hidden
    ) return false;

    const normalized = normalizeOrderId(orderId);
    const currentPayload = state.current.payload;

    // За время сетевого refresh пользователь мог уже отправить сообщение.
    // Поэтому старый ответ никогда не ставим в state.current напрямую:
    // сначала повторно сливаем его с самым свежим локальным состоянием.
    payload = mergeChatPayload(currentPayload, payload);
    payload.summary = suppressReadSummary(normalized, payload.summary);
    payload = applyLatestKnownOrderStatus(payload, normalized);

    const previousSignature = (currentPayload?.messages || []).map(chatMessageSignature).join("\n");
    const nextSignature = (payload.messages || []).map(chatMessageSignature).join("\n");
    state.current.payload = payload;
    renderChatPayload(payload, scrollToEnd);
    if (previousSignature !== nextSignature) {
      state.chatActivityAt = Date.now();
      startChatPolling();
    }
    const readToken = state.current.access?.chatToken || "";
    if (Number(payload.summary?.unread || 0) > 0 && readToken) {
      void markChatReadSnapshot(orderId, readToken, payload);
    }
    return true;
  }

  async function clearClosedClientData() {
    stopRealtimeSubscriptions();
    [
      SAVED_ORDERS_KEY,
      "tomatoCart",
      ORDER_DRAFT_KEY,
      "pendingSheet",
      PENDING_ORDER_REQUEST_KEY,
    ].forEach((key) => localStorage.removeItem(key));
    savedOrders = [];
    state.summaries.clear();
    state.authoritativeOrders.clear();
    state.authoritativeOrderVersions.clear();
    state.firestoreStatusSignals.clear();
    state.firestoreStatusVersions.clear();
    if (state.statusRefreshTimer) {
      clearTimeout(state.statusRefreshTimer);
      state.statusRefreshTimer = 0;
    }
    state.statusRefreshPromise = null;
    state.statusRefreshQueued = false;
    state.access.clear();
    state.chatCache.clear();
    state.chatCatchupNeeded.clear();
    state.lastViewSummarySuccessAt = 0;
    state.lastViewSummaryIdentity = "";
    state.attachmentBlobs.clear();
    state.attachmentFetches.clear();
    try { await clearChatDatabase(); } catch (error) { console.warn("Не удалось очистить локальный чат", error); }
  }

  function seasonCloseDatePassed(config) {
    if (!config?.closeAt) return false;
    const closeTime = new Date(config.closeAt).getTime();
    return Number.isFinite(closeTime) && Date.now() >= closeTime;
  }

  async function initializeOrderChatClient() {
    try {
      state.config = await fetchChatConfig();
    } catch (error) {
      console.warn("Конфигурация чата недоступна, используем последнюю сохранённую", error);
      state.config = readCachedConfig();
    }

    if (!state.config) {
      renderSavedOrdersSummary();
      return;
    }

    const localSeasonId = localStorage.getItem(CHAT_SEASON_KEY);
    const changedSeason = Boolean(localSeasonId && localSeasonId !== state.config.seasonId);
    if (changedSeason || seasonCloseDatePassed(state.config)) {
      stopRealtimeSubscriptions();
      await clearClosedClientData();
    }
    localStorage.setItem(CHAT_SEASON_KEY, state.config.seasonId);

    // Push-click уже передаёт ?chat=<orderId>. Не заставляем пользователя ждать
    // общий chat_summaries (его timeout до 30 секунд): сначала показываем чат из
    // локального savedOrders/cache, а актуальные сводки догружаем параллельно.
    state.initialized = true;
    renderSavedOrdersSummary();
    const currentUrl = new URL(window.location.href);
    const requestedChatId = normalizeOrderId(currentUrl.searchParams.get("chat"));
    const requestedOrder = requestedChatId ? findSavedOrder(requestedChatId) : null;
    if (requestedOrder) {
      currentUrl.searchParams.delete("chat");
      window.history.replaceState({}, "", `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
      void openOrderChat(requestedChatId).catch((error) => {
        console.warn("Не удалось сразу открыть чат из Push", error);
      });
    }

    if (!state.config.seasonClosed) {
      const summariesPromise = refreshChatSummaries();
      if (!requestedOrder) await summariesPromise;
      else void summariesPromise;

      if (chatPushSupported() && Notification.permission === "granted") {
        void syncChatPushSubscriptions().catch((error) => console.warn("Не удалось обновить Push-подписки", error));
      }
    }
  }

  // The same guarded deletion proof as v1.3. No cache miss or network error
  // is a deletion signal. A failed combined request can still use the old
  // lightweight endpoint once, rather than losing the independent reserve.
  function capturePresenceGuards(seasonId) {
    const guards = new Map();
    for (const order of savedOrders.slice(0, SAVED_ORDERS_LIMIT)) {
      const id = normalizeOrderId(order.orderId);
      if (!id || guards.has(id) || (order.seasonId && String(order.seasonId) !== seasonId)) continue;
      guards.set(id, { order, identity: savedDeletionIdentity(order),
        reset: state.orderResetVersions.get(orderKey(id, seasonId)) || 0 });
    }
    return guards;
  }

  async function applyOrderPresenceResult(result, guards, seasonId) {
    if (result?.success !== true || result.source !== "sheets_order_presence_v1" ||
        String(result.seasonId) !== seasonId || String(state.config?.seasonId) !== seasonId ||
        state.config?.seasonClosed || !Array.isArray(result.results) || result.results.length !== guards.size) return;
    const confirmed = new Map();
    for (const item of result.results) {
      const id = normalizeOrderId(item?.orderId);
      if (!guards.has(id) || confirmed.has(id) || typeof item.missing !== "boolean") return;
      confirmed.set(id, item.missing);
    }
    for (const [id, guard] of guards) {
      if (confirmed.get(id) !== true) continue;
      const current = findSavedOrder(id);
      if (!current || current !== guard.order || savedDeletionIdentity(current) !== guard.identity ||
          (state.orderResetVersions.get(orderKey(id, seasonId)) || 0) !== guard.reset) continue;
      await forgetDeletedSavedOrder(current, seasonId);
    }
  }

  async function emergencyOrderPresence(guards, seasonId) {
    if (document.hidden || navigator.onLine === false || !guards.size ||
        String(state.config?.seasonId) !== seasonId || state.config?.seasonClosed) return;
    try {
      const result = await apiPost({ action: "order_presence_check", seasonId,
        orderIds: [...guards.keys()] }, 12000);
      await applyOrderPresenceResult(result, guards, seasonId);
    } catch (error) {
      console.warn("Резервная сверка заказов временно недоступна", error);
    }
  }

  async function refreshChatSummaries() {
    if (state.summariesRefreshPromise) {
      state.summariesRefreshQueued = true;
      return state.summariesRefreshPromise;
    }
    const request = refreshChatSummariesNow().finally(() => {
      if (state.summariesRefreshPromise === request) {
        state.summariesRefreshPromise = null;
      }
      if (state.summariesRefreshQueued) {
        state.summariesRefreshQueued = false;
        if (!document.hidden) void refreshChatSummaries();
      }
    });
    state.summariesRefreshPromise = request;
    return request;
  }

  function viewSummaryIdentity() {
    return JSON.stringify([state.config?.seasonId || "", savedOrders.map(savedDeletionIdentity)]);
  }

  function refreshChatSummariesForView() {
    if (state.summariesRefreshPromise) {
      window.TomatoEconomy?.count("gas:view_summary_joined");
      return state.summariesRefreshPromise;
    }
    const activeChatsHealthy = savedOrders.every(order => {
      const summary = state.summaries.get(normalizeOrderId(order.orderId));
      return summary && (summary.isActive !== true || isChatRealtimeHealthy(order.orderId));
    });
    if (allOrderStatusesHealthy() && activeChatsHealthy && state.lastViewSummaryIdentity === viewSummaryIdentity() &&
        Date.now() - state.lastViewSummarySuccessAt < VIEW_SUMMARY_COALESCE_MS) {
      window.TomatoEconomy?.count("gas:view_summary_skipped");
      return Promise.resolve();
    }
    return refreshChatSummaries();
  }

  function hasConfirmedOrderStatus(summary) {
    return Boolean(
      summary
      && !summary.statusUnavailable
      && ["unpaid", "debt", "paid", "issued"].includes(String(summary.status || ""))
    );
  }

  async function forgetRejectedChatAccess(order, rejectedToken, expectedVersion) {
    const orderId = normalizeOrderId(order?.orderId);
    const key = orderKey(orderId);
    if (!rejectedToken || expectedVersion !== (state.orderResetVersions.get(key) || 0)) return false;
    const access = await getAccess(orderId);
    if (expectedVersion !== (state.orderResetVersions.get(key) || 0)
      || access?.chatToken !== rejectedToken || findSavedOrder(orderId) !== order) return false;

    // A server denial is final for this token, unlike a timeout. Forget only
    // its local incarnation; the next existing refresh reads facts by phone.
    state.orderResetVersions.set(key, expectedVersion + 1);
    try { state.realtimeSubscriptions.get(key)?.(); } catch { /* best effort */ }
    window.tomatoOrderStatus?.close(state.config?.seasonId || "", orderId);
    ["access", "chatCache", "realtimeSubscriptions", "realtimeConnections",
      "realtimeReady", "realtimeRelinking", "accessVerification", "draftAccessPrimed",
      "createPromises", "orderStatusSourceVersions", "chatCatchupNeeded"].forEach(name => state[name]?.delete(key));
    state.pushPendingAccess.delete(orderId);
    [state.pushSyncSuccessAt, state.pushSyncDeniedAt].forEach(entries => {
      for (const pushKey of entries.keys()) {
        if (pushKey.startsWith(`${orderId}:`)) entries.delete(pushKey);
      }
    });
    ["summaries", "readStates", "authoritativeOrders", "authoritativeOrderVersions",
      "firestoreStatusSignals", "firestoreStatusVersions"].forEach(name => state[name]?.delete(orderId));
    const reset = Promise.allSettled([dbDelete("access", key), dbDelete("chats", key)]);
    state.orderResetPromises.set(key, reset);
    if (normalizeOrderId(state.current?.order?.orderId) === orderId) closeOrderChat(false);
    await reset;
    if (state.orderResetPromises.get(key) === reset) state.orderResetPromises.delete(key);
    return true;
  }

  // Only callers with an explicit, current, authoritative deletion may enter.
  // The generation/reset check belongs to the event or the in-flight request.
  async function forgetDeletedSavedOrder(order, seasonId = state.config?.seasonId) {
    const orderId = normalizeOrderId(order?.orderId);
    if (!orderId || !seasonId || seasonId !== state.config?.seasonId ||
        (order.seasonId && String(order.seasonId) !== String(seasonId)) ||
        findSavedOrder(orderId) !== order) return false;
    const key = orderKey(orderId, seasonId);
    const next = savedOrders.filter(item => item !== order);
    // Persist first: a storage failure is not a successful deletion.
    localStorage.setItem(SAVED_ORDERS_KEY, JSON.stringify(next.slice(0, SAVED_ORDERS_LIMIT)));
    savedOrders = next;
    state.orderResetVersions.set(key, (state.orderResetVersions.get(key) || 0) + 1);
    try { state.realtimeSubscriptions.get(key)?.(); } catch { /* best effort */ }
    try { window.tomatoOrderStatus?.close(seasonId, orderId); } catch { /* best effort */ }
    ["access", "chatCache", "realtimeSubscriptions", "realtimeConnections", "realtimeReady",
      "realtimeRelinking", "accessVerification", "draftAccessPrimed", "createPromises",
      "orderStatusSourceVersions", "chatHistoryCheckedAt", "chatCatchupNeeded"].forEach(name => state[name]?.delete(key));
    ["summaries", "authoritativeOrders", "authoritativeOrderVersions", "firestoreStatusSignals",
      "firestoreStatusVersions", "readStates", "pushPendingAccess"].forEach(name => state[name]?.delete(orderId));
    [state.pushSyncSuccessAt, state.pushSyncDeniedAt].forEach(entries => {
      for (const pushKey of entries.keys()) if (pushKey.startsWith(`${orderId}:`)) entries.delete(pushKey);
    });
    // Stop callbacks and clear cached access/history only for this order.
    const reset = Promise.allSettled([dbDelete("access", key), dbDelete("chats", key)]);
    state.orderResetPromises.set(key, reset);
    if (normalizeOrderId(state.current?.order?.orderId) === orderId) closeOrderChat(false);
    if (normalizeOrderId(state.shareOrderId) === orderId) {
      state.shareOrderId = "";
      if (elements.shareModal) hideOverlay(elements.shareModal);
    }
    window.closeDeletedSavedOrderCard_?.(orderId);
    renderSavedOrdersSummary();
    if (document.getElementById("savedOrdersModal")?.style.display === "flex") renderSavedOrdersList();
    updateAppBadge();
    await reset;
    if (state.orderResetPromises.get(key) === reset) state.orderResetPromises.delete(key);
    return true;
  }

  function savedDeletionIdentity(order) {
    return JSON.stringify([order?.seasonId || "", order?.phone || "", order?.createdAt || "",
      order?.submissionId || "", latestSubmissionId(order)]);
  }

  async function preserveOrMarkUnavailableSummary(order, forceUnavailable = false) {
    const orderId = normalizeOrderId(order?.orderId);
    if (!orderId) return;

    const current = state.summaries.get(orderId) || null;
    if (!forceUnavailable && hasConfirmedOrderStatus(current)) return;

    const cached = await readCachedChat(orderId).catch(() => null);
    const cachedSummary = cached?.summary || null;
    if (!forceUnavailable && hasConfirmedOrderStatus(cachedSummary)) {
      const corrected = applyLatestKnownOrderStatus({ summary: cachedSummary }, orderId);
      state.summaries.set(orderId, {
        ...corrected.summary,
        statusUnavailable: false,
      });
      return;
    }

    const unavailable = {
      ...(current || cachedSummary || {}),
      orderId,
      chatCreated: Boolean(current?.chatCreated || cachedSummary?.chatCreated),
      isActive: Boolean(current?.isActive || cachedSummary?.isActive),
      unread: Number(current?.unread ?? cachedSummary?.unread) || 0,
      lastMessage: String(current?.lastMessage || cachedSummary?.lastMessage || ""),
      lastAt: String(current?.lastAt || cachedSummary?.lastAt || ""),
      statusUnavailable: true,
    };
    const corrected = applyLatestKnownOrderStatus({ summary: unavailable }, orderId);
    if (hasConfirmedOrderStatus(corrected.summary)) {
      corrected.summary.statusUnavailable = false;
    }
    state.summaries.set(orderId, corrected.summary);
  }

  async function refreshChatSummariesNow() {
    const refreshSequence = ++state.summaryRefreshSequence;
    state.lastStatusSummaryAt = Date.now();
    state.lastViewSummarySuccessAt = 0;
    if (!state.config || state.config.seasonClosed || !savedOrders.length) {
      state.summaries.clear();
      updateAppBadge();
      return;
    }
    const entries = [];
    const requestSeason = String(state.config.seasonId);
    const presenceGuards = capturePresenceGuards(requestSeason);
    const viewIdentity = viewSummaryIdentity();
    const requestedIdentities = new Map();
    const requestedAccessVersions = new Map();
    const savedIdentity = (order) => JSON.stringify([order?.submissionId || "", order?.createdAt || "", order?.phone || ""]);
    // IndexedDB must not block the Sheets-only deletion reserve. Read all
    // access tokens in parallel, and omit only the unavailable summary entry
    // if local storage is hanging. Presence still covers every captured order.
    await Promise.all([...presenceGuards].map(async ([id, guard]) => {
      let timer;
      try {
        const access = await Promise.race([
          getAccess(guard.order.orderId),
          new Promise((_, reject) => { timer = window.setTimeout(() => reject(new Error("Access read timeout")), 2000); }),
        ]);
        if (String(state.config?.seasonId) !== requestSeason || findSavedOrder(id) !== guard.order ||
            savedDeletionIdentity(guard.order) !== guard.identity ||
            (state.orderResetVersions.get(orderKey(id, requestSeason)) || 0) !== guard.reset) return;
        requestedIdentities.set(id, savedIdentity(guard.order));
        requestedAccessVersions.set(id, guard.reset);
        entries.push({
          orderId: guard.order.orderId,
          phone: guard.order.phone,
          chatToken: access?.chatToken || "",
          includeChatMetadata: !isChatRealtimeHealthy(id),
        });
      } catch (error) {
        // Missing access is not a deletion proof; the next normal refresh can
        // retrieve full status without risking the independent presence check.
      } finally { if (timer) window.clearTimeout(timer); }
    }));

    try {
      if (!presenceGuards.size || String(state.config?.seasonId) !== requestSeason) return;
      let combined;
      try {
        combined = await apiPost({ action: "order_sync_check", seasonId: requestSeason,
          orderIds: [...presenceGuards.keys()], orders: entries, orderFactsOnly: true }, 30000);
        if (combined.source !== "sheets_order_sync_v2") throw new Error("Неизвестный ответ сверки");
      } catch (error) {
        // A transport timeout can prevent even a valid header result from
        // reaching the browser. Preserve the known-working v1.3 reserve.
        await emergencyOrderPresence(presenceGuards, requestSeason);
        throw error;
      }
      const result = combined.summary;
      const positive = new Set((Array.isArray(result?.summaries) ? result.summaries : [])
        .flatMap(item => [normalizeOrderId(item?.order?.orderId), normalizeOrderId(item?.summary?.orderId)])
        .filter(Boolean));
      const contradictory = Array.isArray(combined.presence?.results) &&
        combined.presence.results.some(item => item?.missing === true && positive.has(normalizeOrderId(item.orderId)));
      if (!contradictory) await applyOrderPresenceResult(combined.presence, presenceGuards, requestSeason);
      if (result?.success !== true) throw new Error(result?.error || "Сводки временно недоступны");
      // Only the independent header result can delete a local order. A
      // malformed header, access rejection or contradictory summary is not proof.
      if (refreshSequence !== state.summaryRefreshSequence ||
          state.config?.seasonId !== requestSeason || String(result.seasonId) !== String(requestSeason)) return;
      const returnedSummaries = Array.isArray(result?.summaries) ? result.summaries : [];
      const returnedOrderIds = new Set();
      const tokenOrderIds = new Set(entries.filter((entry) => entry.chatToken)
        .map((entry) => normalizeOrderId(entry.orderId)));
      returnedSummaries.forEach((item) => {
        const key = normalizeOrderId(item.order?.orderId || item.summary?.orderId);
        if (!key || !findSavedOrder(key) || findSavedOrder(key) !== presenceGuards.get(key)?.order ||
            requestedIdentities.get(key) !== savedIdentity(findSavedOrder(key))) return;
        returnedOrderIds.add(key);
        if (tokenOrderIds.has(key) && item.summary?.isActive === true) {
          rememberChatAccessVerified(key);
        }
        if (item.summaryMode === "order_facts") {
          const previous = state.summaries.get(key) || {};
          ["unread", "lastMessage", "lastAt", "attachmentBytes", "attachmentRemainingBytes"].forEach((field) => {
            if (Object.prototype.hasOwnProperty.call(previous, field)) item.summary[field] = previous[field];
          });
        }
        item.summary = suppressReadSummary(key, item.summary);
        rememberDurableReadFloor(key, item.summary);

        // chat_summaries — подтверждённое состояние из Google Sheets.
        rememberAuthoritativeOrderState(key, item.order, item.summary);
        const authoritativePayload = applyLatestKnownOrderStatus(
          { order: item.order || {}, summary: item.summary || {} },
          key,
        );
        item.order = authoritativePayload.order;
        item.summary = authoritativePayload.summary;
        item.summary = preserveNewerChatPreview(state.summaries.get(key), item.summary);
        state.summaries.set(key, item.summary);

        const confirmedPickup = requestedIdentities.get(key) === savedIdentity(findSavedOrder(key))
          ? item.order?.pickup : undefined;
        updateSavedOrderFromSnapshot(key, item.order, result.seasonId, confirmedPickup);
      });
      await Promise.all(returnedSummaries.map(async (item) => {
        const itemOrderId = item.order?.orderId || item.summary?.orderId;
        const key = normalizeOrderId(itemOrderId);
        if (!returnedOrderIds.has(key) || findSavedOrder(key) !== presenceGuards.get(key)?.order) return;
        const cached = await readCachedChat(itemOrderId);
        if (findSavedOrder(key) !== presenceGuards.get(key)?.order) return;
        await cacheChat(itemOrderId, {
          ...(cached || {}),
          order: item.order || cached?.order,
          summary: item.summary || cached?.summary,
          messagesMode: "full",
          messages: Array.isArray(cached?.messages) ? cached.messages : [],
        });
        const access = await getAccess(itemOrderId).catch(() => null);
        const savedOrder = findSavedOrder(itemOrderId);
        if (savedOrder && typeof ensureOrderStatusRealtime === "function") {
          void ensureOrderStatusRealtime(savedOrder, item.order, result.seasonId, access);
        }
        if (access?.chatToken && savedOrder && item.summary?.isActive === true) {
          void ensureRealtimeOrder(savedOrder, access).catch((error) => {
            console.warn("Realtime-подписка заказа отложена", error);
          });
        }
      }));
      const summaryFailures = Array.isArray(result.summaryFailures) ? result.summaryFailures : [];
      for (const failure of summaryFailures) {
        if (failure.code !== "CHAT_ACCESS_DENIED") continue;
        const id = normalizeOrderId(failure.orderId);
        const order = findSavedOrder(id);
        const entry = entries.find(item => normalizeOrderId(item.orderId) === id);
        if (order && requestedIdentities.get(id) === savedIdentity(order)) {
          await forgetRejectedChatAccess(order, entry?.chatToken, requestedAccessVersions.get(id));
        }
      }
      await Promise.all(savedOrders.map((order) => {
        const id = normalizeOrderId(order.orderId);
        if (returnedOrderIds.has(id)) return null;
        if (requestedIdentities.get(id) !== savedIdentity(order)) return null;
        // Missing/contradictory/failed results not confirmed above preserve the card.
        return preserveOrMarkUnavailableSummary(order);
      }));
      // Do not suppress UI refresh after incomplete/contradictory responses.
      if (!contradictory && combined.presence?.success === true &&
          combined.presence?.source === "sheets_order_presence_v1" &&
          String(combined.presence.seasonId) === requestSeason &&
          Array.isArray(combined.presence.results) && combined.presence.results.length === presenceGuards.size &&
          combined.presence.results.every(item => presenceGuards.has(normalizeOrderId(item?.orderId)) && item.missing === false) &&
          new Set(combined.presence.results.map(item => normalizeOrderId(item.orderId))).size === presenceGuards.size &&
          returnedOrderIds.size === presenceGuards.size && !summaryFailures.length &&
          viewIdentity === viewSummaryIdentity()) {
        state.lastViewSummarySuccessAt = Date.now();
        state.lastViewSummaryIdentity = viewIdentity;
      }
    } catch (error) {
      if (refreshSequence !== state.summaryRefreshSequence) return;
      if (error?.code !== "REQUEST_TIMEOUT") {
        console.warn("Не удалось обновить сводки чата", error);
      }
      for (const order of savedOrders) {
        await preserveOrMarkUnavailableSummary(order);
      }
    }
    updateAppBadge();
    renderSavedOrdersSummary();
    if (document.getElementById("savedOrdersModal")?.style.display === "flex") {
      renderSavedOrdersList();
    }

    // Если чат открыт, сразу применяем подтверждённый Sheets-статус к шапке,
    // не дожидаясь нового Firestore snapshot.
    if (state.current?.payload && !elements.chatModal.hidden) {
      const currentOrderId = normalizeOrderId(state.current.order?.orderId);
      const correctedPayload = applyLatestKnownOrderStatus(
        state.current.payload,
        currentOrderId,
      );
      state.current.payload = correctedPayload;
      void cacheChat(currentOrderId, correctedPayload);
      renderChatPayload(correctedPayload, false);
    }
  }

  function initializeSubmittedOrderStatus(saved) {
    const orderId = normalizeOrderId(saved?.orderId);
    if (!orderId || findSavedOrder(orderId) !== saved) return;
    const seasonId = saved.seasonId || state.config?.seasonId || "";
    const key = orderKey(orderId, seasonId);
    if (!state.orderResetVersions) state.orderResetVersions = new Map();
    state.orderResetVersions.set(key, (state.orderResetVersions.get(key) || 0) + 1);
    // A new receipt can reuse a cleared sheet's number. Its former local chat
    // is a different order; add-ons and repeated receipts never enter here.
    try { state.realtimeSubscriptions?.get(key)?.(); } catch { /* best effort */ }
    if (typeof window !== "undefined") window.tomatoOrderStatus?.close(seasonId, orderId);
    ["access", "chatCache", "realtimeSubscriptions", "realtimeConnections",
      "realtimeReady", "realtimeRelinking", "accessVerification", "draftAccessPrimed",
      "pushPendingAccess", "pushSyncSuccessAt", "pushSyncDeniedAt", "createPromises", "chatCatchupNeeded"]
      .forEach(name => state[name]?.delete(key));
    ["readStates", "firestoreStatusSignals", "firestoreStatusVersions"]
      .forEach(name => state[name]?.delete(orderId));
    if (!state.orderResetPromises) state.orderResetPromises = new Map();
    const reset = typeof dbDelete === "function"
      ? Promise.allSettled([dbDelete("access", key), dbDelete("chats", key)])
      : Promise.resolve();
    state.orderResetPromises.set(key, reset);
    void reset.finally(() => {
      if (state.orderResetPromises.get(key) === reset) state.orderResetPromises.delete(key);
    });
    const facts = { status: "unpaid", statusLabel: "НЕ ОПЛАЧЕНО",
      total: Number(saved.total) || 0, prepayment: 0, debt: Number(saved.total) || 0, issued: false };
    state.authoritativeOrders.delete(orderId);
    state.authoritativeOrderVersions.delete(orderId);
    state.orderStatusSourceVersions.delete(orderKey(orderId));
    state.summaryRefreshSequence += 1;
    rememberAuthoritativeOrderState(orderId, facts, facts);
    state.summaries.set(orderId, { orderId, ...facts, chatCreated: false, isActive: false,
      unread: 0, lastMessage: "", lastAt: "", statusUnavailable: false });
    state.lastStatusSummaryAt = Date.now();
    renderSavedOrdersSummary();
    // The original successful submission ID authorizes the first status link.
    // Do not pass the browser birth as if it were a confirmed Sheets date.
    void ensureOrderStatusRealtime(saved, { createdAt: "" }, seasonId);
  }

  function allOrderStatusesHealthy() {
    const bridge = window.tomatoOrderStatus;
    return savedOrders.length > 0 && savedOrders.every(order =>
      bridge?.isHealthy(state.config?.seasonId || "", order.orderId));
  }

  async function ensureOrderStatusRealtime(saved, confirmedOrder, seasonId, access = null) {
    const bridge = window.tomatoOrderStatus;
    if (!bridge || !confirmedOrder || !saved.phone || !seasonId) return false;
    const orderId = normalizeOrderId(saved.orderId);
    const key = orderKey(orderId);
    const sheetVersion = Number(String(confirmedOrder.revision || "").split("|")[0]) || 0;
    state.orderStatusSourceVersions.set(key, Math.max(sheetVersion, state.orderStatusSourceVersions.get(key) || 0));
    const ownerIdentity = JSON.stringify([saved.phone, saved.createdAt, latestSubmissionId(saved)]);
    const resetVersion = state.orderResetVersions.get(key) || 0;
    return bridge.connect({ apiUrl: chatApiUrl(), seasonId, orderId,
      phone: saved.phone, createdAt: confirmedOrder.createdAt || "",
      requestId: Array.isArray(saved.requestIds) ? saved.requestIds[0] || "" : "",
      chatToken: access?.chatToken || "",
      ownerIdentity,
      onData: facts => {
        const currentSaved = findSavedOrder(orderId);
        if (!currentSaved || String(state.config?.seasonId) !== String(seasonId) ||
          (currentSaved.seasonId && String(currentSaved.seasonId) !== String(seasonId)) ||
          (state.orderResetVersions.get(key) || 0) !== resetVersion ||
          JSON.stringify([currentSaved.phone, currentSaved.createdAt,
          latestSubmissionId(currentSaved)]) !== ownerIdentity) return;
        const currentPayload = state.current && normalizeOrderId(state.current.order?.orderId) === orderId
          ? state.current.payload : null;
        const cached = currentPayload || state.chatCache.get(key)?.payload;
        const cachedVersion = Number(String(cached?.order?.revision || "").split("|")[0]) || 0;
        if (facts.sourceVersion < Math.max(cachedVersion, state.orderStatusSourceVersions.get(key) || 0)) return;
        if (facts.status === "deleted") {
          if (facts.deleted !== true || facts.source !== "appscript_order_status") return;
          // order-status-client already validated the authenticated viewer,
          // generation, server snapshot and strictly increasing sourceVersion.
          state.summaryRefreshSequence += 1;
          void forgetDeletedSavedOrder(currentSaved, seasonId).catch(error =>
            console.warn("Не удалось удалить локальную карточку заказа", error));
          return;
        }
        const previous = cached?.order;
        const activeOpenChat = currentPayload && !elements.chatModal.hidden
          && (cached.summary?.chatCreated || cached.summary?.isActive);
        const paymentChanged = previous && ["paid", "unpaid"].includes(facts.status)
          && (previous.status !== facts.status || Number(previous.prepayment) !== Number(facts.prepayment));
        const paired = cached?.messages?.some(message => message.sender === "system"
          && message.snapshot?.status === facts.status
          && Number(message.snapshot?.prepayment) === Number(facts.prepayment)
          && Number(String(message.snapshot?.revision || "").split("|")[0]) >= facts.sourceVersion);
        // The chat's confirmed order snapshot carries the canonical message.
        // A faster status-only listener waits for that same UI update; MAX and
        // closed chats still receive their status immediately.
        if (activeOpenChat && paymentChanged && !paired) return;
        state.orderStatusSourceVersions.set(key, facts.sourceVersion);
        state.summaryRefreshSequence += 1;
        // Compare server revisions above; the client wall clock is not proof
        // that its cached status is newer than this confirmed Sheets state.
        rememberAuthoritativeOrderState(orderId, facts, facts,
          Math.max(facts.sourceVersion, state.authoritativeOrderVersions.get(orderId) || 0));
        const summary = applyLatestKnownOrderStatus({ summary: state.summaries.get(orderId) || {} }, orderId).summary;
        state.summaries.set(orderId, { ...summary, statusUnavailable: false });
        // Status-only facts must not zero items, package count or chat metadata.
        updateSavedOrderFromSnapshot(orderId, { ...currentSaved, ...facts,
          itemCount: currentSaved.totalItems, items: currentSaved.items }, seasonId);
        if (cached) {
          const corrected = applyLatestKnownOrderStatus(cached, orderId);
          void cacheChat(orderId, corrected);
          if (currentPayload) {
            state.current.payload = corrected;
            if (!elements.chatModal.hidden) renderChatPayload(corrected, false);
          }
        }
        renderSavedOrdersSummary();
        if (document.getElementById("savedOrdersModal")?.style.display === "flex") renderSavedOrdersList();
      },
      onHealth: () => { /* the next scheduler tick chooses the safe interval */ },
      onError: error => console.warn("Realtime статуса отложен; остаётся сверка GS", error),
    });
  }

  function applyPushedOrderFacts(orderIdValue, pushedOrder, revisionValue) {
    const orderId = normalizeOrderId(orderIdValue);
    if (!orderId || !pushedOrder || typeof pushedOrder !== "object") return false;
    if (normalizeOrderId(pushedOrder.orderId || pushedOrder.id) !== orderId) return false;
    if (!["unpaid", "debt", "paid", "issued"].includes(String(pushedOrder.status || ""))) return false;
    const revision = String(revisionValue || pushedOrder.revision || "");
    const version = Number(revision.split("|")[0]) || Date.parse(pushedOrder.updatedAt || "") || 0;
    if (!version || version < (state.authoritativeOrderVersions.get(orderId) || 0)) return false;
    const snapshot = {
      orderId,
      status: String(pushedOrder.status),
      statusLabel: pushedOrder.status === "debt" ? "Требуется доплатить"
        : pushedOrder.status === "paid" ? "Оплачено"
        : pushedOrder.status === "issued" ? "Выдан" : "Не оплачено",
      total: Math.max(Number(pushedOrder.total) || 0, 0),
      itemCount: Math.max(Number(pushedOrder.itemCount) || 0, 0),
      prepayment: Math.max(Number(pushedOrder.prepayment) || 0, 0),
      debt: Math.max(Number(pushedOrder.debt) || 0, 0),
      issued: pushedOrder.status === "issued",
    };
    rememberAuthoritativeOrderState(orderId,snapshot,snapshot,version);
    const previousSummary = state.summaries.get(orderId) || {};
    const corrected = applyLatestKnownOrderStatus({
      order:snapshot,
      summary:{...previousSummary,...snapshot},
    },orderId);
    state.summaries.set(orderId,corrected.summary);
    updateSavedOrderFromSnapshot(orderId,corrected.order,state.config?.seasonId || "");
    renderSavedOrdersSummary();
    if (document.getElementById("savedOrdersModal")?.style.display === "flex") renderSavedOrdersList();
    updateAppBadge();
    if (state.current?.payload && normalizeOrderId(state.current.order?.orderId) === orderId) {
      state.current.payload = applyLatestKnownOrderStatus(state.current.payload,orderId);
      renderChatPayload(state.current.payload,false);
    }
    return true;
  }

  function getOrderChatUnreadTotal() {
    let total = 0;
    state.summaries.forEach((summary) => { total += Number(summary?.unread) || 0; });
    return total;
  }

  function updateAppBadge() {
    const unread = getOrderChatUnreadTotal();
    try {
      if (unread && navigator.setAppBadge) navigator.setAppBadge(unread);
      else if (!unread && navigator.clearAppBadge) navigator.clearAppBadge();
      const payload = { type: "catalog-badge-sync", count: unread };
      if (navigator.serviceWorker?.controller) {
        navigator.serviceWorker.controller.postMessage(payload);
      } else if ("serviceWorker" in navigator) {
        void navigator.serviceWorker.ready.then((registration) => {
          registration.active?.postMessage(payload);
        });
      }
    } catch (error) {
      console.warn("Badge PWA недоступен", error);
    }
  }

  function statusClass(status) {
    return ["paid", "debt", "issued"].includes(status) ? status : "unpaid";
  }

  function effectiveOrderStatus(source) {
    const status = String(source?.status || "unpaid");
    if (status === "issued") return status;
    const prepayment = Number(source?.prepayment) || 0;
    const debt = Number(source?.debt) || 0;
    // После изменения уже оплаченного заказа поле status может ещё быть paid,
    // но новый total и debt уже актуальны. Остаток долга имеет приоритет.
    if (prepayment > 0 && debt > 0) return "debt";
    return status;
  }

  function effectiveOrderStatusLabel(source) {
    if (source?.statusUnavailable) return "СТАТУС НЕДОСТУПЕН";
    if (source?.statusPending) return "СТАТУС ОБНОВЛЯЕТСЯ";
    const status = effectiveOrderStatus(source);
    if (status === "debt") {
      const debt = Number(source?.debt) || 0;
      return `ДОПЛАТИТЬ ${debt.toLocaleString("ru-RU")}\u00A0₽`;
    }
    return source?.statusLabel || "НЕ ОПЛАЧЕНО";
  }

  function displayOrderStatus(orderIdValue, fallback) {
    const orderId = normalizeOrderId(orderIdValue);
    const authoritative = state.authoritativeOrders.get(orderId);
    const summary = state.summaries.get(orderId);
    if (summary?.statusUnavailable) return { ...(fallback || {}), statusUnavailable: true };
    const confirmed = [authoritative, summary].find((source) =>
      source && !source.statusUnavailable
      && ["unpaid", "debt", "paid", "issued"].includes(String(source.status || ""))
    );
    if (!confirmed) return fallback || null;
    const saved = findSavedOrder(orderId);
    if (saved && Number.isFinite(Number(saved.total)) && Number.isFinite(Number(confirmed.total))
      && Number(saved.total) !== Number(confirmed.total)) {
      return { ...(fallback || {}), statusPending: true, statusUnavailable: false };
    }
    const result = { ...(fallback || {}), statusUnavailable: false };
    AUTHORITATIVE_ORDER_FIELDS.forEach((field) => {
      if (confirmed[field] !== undefined && confirmed[field] !== null) {
        result[field] = confirmed[field];
      }
    });
    return result;
  }

  function formatChatTime(value) {
    const date = new Date(value || "");
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  }

  function chatDateKey(value) {
    const date = new Date(value || "");
    if (Number.isNaN(date.getTime())) return "";
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  }

  function formatChatDate(value) {
    const date = new Date(value || "");
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  }

  function renderChatDateDivider(value) {
    const divider = document.createElement("div");
    divider.className = "chat-date-divider";
    divider.textContent = formatChatDate(value);
    return divider;
  }

  function appendSavedOrderChatControls(card, order) {
    const orderId = normalizeOrderId(order.orderId);
    const summary = state.summaries.get(orderId) || null;
    const displayStatus = displayOrderStatus(orderId, summary);
    const status = card.querySelector(".saved-order-card-status") || document.createElement("strong");
    status.className = displayStatus?.statusUnavailable || displayStatus?.statusPending
      ? "saved-order-card-status"
      : `saved-order-card-status ${statusClass(effectiveOrderStatus(displayStatus))}`;
    status.textContent = displayStatus?.statusUnavailable
      ? "СТАТУС НЕДОСТУПЕН"
      : displayStatus ? effectiveOrderStatusLabel(displayStatus) : "СТАТУС ОБНОВЛЯЕТСЯ";
    if (!card.contains(status)) card.appendChild(status);

    const chatButton = document.createElement("button");
    chatButton.type = "button";
    chatButton.className = "saved-order-chat-link";
    const icon = document.createElement("span");
    icon.className = "saved-order-chat-icon";
    icon.setAttribute("aria-hidden", "true");
    const iconImage = document.createElement("img");
    iconImage.src = "./chat-icon.png";
    iconImage.alt = "";
    icon.appendChild(iconImage);

    const copy = document.createElement("span");
    copy.className = "saved-order-chat-copy";
    const title = document.createElement("strong");
    const preview = document.createElement("small");
    if (summary?.chatCreated) {
      title.textContent = `Чат по заказу ${orderId}`;
      const cachedHistory = state.chatCache.get(orderKey(orderId))?.payload;
      const cachedLast = !summary.statusUnavailable && !cachedHistory?.localPending
        ? cachedHistory?.messages?.at(-1) : null;
      const cachedPreview = String(cachedLast?.text || "").trim()
        || (cachedLast?.type === "order_card" ? "Карточка заказа"
          : cachedLast?.type === "payment_card" ? "Реквизиты для оплаты"
          : cachedLast?.type === "attachment" ? "Вложение" : "");
      preview.textContent = summary.lastMessage && summary.lastMessage !== "Сообщений пока нет"
        ? summary.lastMessage : cachedPreview || "История переписки";
    } else {
      title.textContent = "Написать продавцу";
      preview.textContent = "Задать вопрос по заказу";
    }
    copy.append(title, preview);

    const meta = document.createElement("span");
    meta.className = "saved-order-chat-meta";
    const time = document.createElement("span");
    time.textContent = formatChatTime(summary?.lastAt);
    meta.appendChild(time);
    if (Number(summary?.unread) > 0) {
      const unread = document.createElement("i");
      unread.className = "saved-order-chat-unread";
      unread.textContent = String(summary.unread);
      unread.title = `${summary.unread} новых`;
      meta.appendChild(unread);
    }

    const chevron = document.createElement("span");
    chevron.className = "saved-order-chat-chevron";
    chevron.textContent = "›";
    chevron.setAttribute("aria-hidden", "true");
    chatButton.append(icon, copy, meta, chevron);
    chatButton.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      // Opening a saved MAX order is only a view. Its first customer message
      // activates the chat; the checkout choice is handled separately.
      void openOrderChat(orderId);
    });
    card.appendChild(chatButton);
  }

  function showOverlay(element) {
    element.hidden = false;
    element.setAttribute("aria-hidden", "false");
    lockBody();
  }

  function hideOverlay(element) {
  // Перед скрытием убираем фокус с кнопки внутри окна.
  if (
    document.activeElement &&
    element.contains(document.activeElement)
  ) {
    document.activeElement.blur();
  }

  element.hidden = true;
  element.setAttribute("aria-hidden", "true");

  const savedOrdersModal =
    document.getElementById("savedOrdersModal");

  const anotherOpen = [
    elements.shareModal,
    elements.chatModal,
    elements.restoreModal,
    elements.pushModal
  ].some((item) => item && !item.hidden);

  if (
    anotherOpen ||
    savedOrdersModal?.style.display === "flex"
  ) {
    lockBody();
  } else {
    unlockBody();
  }
}

  function setInlineError(element, message = "") {
    element.textContent = message;
    element.hidden = !message;
  }

  function openOrderShareChooser(orderId) {
    state.shareOrderId = normalizeOrderId(orderId);
    setInlineError(elements.shareError, "");
    showOverlay(elements.shareModal);
  }

  async function chooseInternalChat() {
    const order = findSavedOrder(state.shareOrderId);
    if (!order) {
      setInlineError(elements.shareError, "Сохранённый заказ не найден.");
      return;
    }

    order.contactChannel = "chat";
    persistSavedOrders();

    elements.chooseChat.disabled = true;
    setInlineError(elements.shareError, "");
    try {
      hideOverlay(elements.shareModal);
      document.getElementById("sheetModal").style.display = "none";
      localStorage.removeItem("pendingSheet");
      await openOrderChat(order.orderId);
    } catch (error) {
      showOverlay(elements.shareModal);
      setInlineError(elements.shareError, error.message || "Не удалось открыть чат.");
    } finally {
      elements.chooseChat.disabled = false;
    }
  }

 async function chooseMax() {
  const order =
    findSavedOrder(state.shareOrderId);

  if (order) {
    order.contactChannel = "max";
    persistSavedOrders();
  }

  hideOverlay(elements.shareModal);
  await shareOrderCardToMax_();
}

  function showChatLoading(value) {
    elements.chatLoading.hidden = !value;
    if (value) elements.chatLoading.textContent = "Открываем чат…";
  }

  function setChatError(message = "") {
    elements.chatError.textContent = message;
    elements.chatError.hidden = !message;
  }

  function latestSubmissionId(order) {
    const requestIds = Array.isArray(order?.requestIds) ? order.requestIds : [];
    return String(order?.lastSubmissionRequestId || requestIds[requestIds.length - 1] || "");
  }

  async function ensureChatAccess(order, existingAccess = null) {
  let access = existingAccess || await getAccess(order.orderId);

  if (access?.chatToken) {
    const submissionId = latestSubmissionId(order);
    if (
      order.contactChannel === "chat" &&
      submissionId &&
      (access.activatedSubmissionId !== submissionId || access.chatCreated !== true)
    ) {
      const result = await apiPost({
        action: "chat_activate",
        orderId: order.orderId,
        chatToken: access.chatToken,
        submissionId,
        clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        initialMode: order.lastSubmissionMode === "addon" ? "addon" : "normal",
        initialItems: order.lastSubmissionMode === "addon"
          ? (order.lastSubmissionItems || [])
          : [],
        initialTotal: order.lastSubmissionMode === "addon"
          ? Number(order.lastSubmissionTotal) || 0
          : 0,
      }, 25000);
      access = await putAccess(order.orderId, {
        activatedSubmissionId: submissionId,
        chatCreated: true,
        contactChannel: "chat",
      });
      return { ...access, initialPayload: result };
    }
    return access;
  }

  const key =
    orderKey(order.orderId);

  if (state.createPromises.has(key)) {
    return state.createPromises.get(key);
  }

  const request = (async () => {
    const requestId =
      access?.pendingCreateRequestId ||
      randomRequestId("create");

    access = await putAccess(
      order.orderId,
      {
        pendingCreateRequestId:
          requestId
      }
    );

    const result = await apiPost({
      action: "chat_create",
      orderId: order.orderId,
      phone: order.phone,
      requestId,

      clientTimeZone:
        Intl.DateTimeFormat()
          .resolvedOptions()
          .timeZone,

      emptyInitialChat:
        order.contactChannel !== "chat",
      contactChannel: order.contactChannel === "max" || order.contactChannel === "chat"
        ? order.contactChannel
        : "",
      initialMode: order.lastSubmissionMode === "addon" ? "addon" : "normal",
      initialItems: order.lastSubmissionMode === "addon"
        ? (order.lastSubmissionItems || [])
        : [],
      initialTotal: order.lastSubmissionMode === "addon"
        ? Number(order.lastSubmissionTotal) || 0
        : 0,
    }, 25000);

    access = await putAccess(
      order.orderId,
      {
        chatToken: result.chatToken,
        pendingCreateRequestId: "",
        chatCreated: result.summary?.chatCreated === true,
        contactChannel: result.summary?.contactChannel || order.contactChannel || "",
        activatedSubmissionId: order.contactChannel === "chat"
          ? latestSubmissionId(order)
          : "",
      }
    );

    return {
      ...access,
      chatToken: result.chatToken,
      initialPayload: result,
    };
  })();

  state.createPromises.set(
    key,
    request
  );

  try {
    return await request;
  } finally {
    state.createPromises.delete(key);
  }
}

  function getChatGreeting() {
  const hour = new Date().getHours();

  if (hour >= 5 && hour <= 10) return "Доброе утро";
  if (hour >= 11 && hour <= 17) return "Добрый день";
  if (hour >= 18 && hour <= 22) return "Добрый вечер";

  return "Доброй ночи";
}

  function buildPendingInitialPayload(order) {
  const orderId = normalizeOrderId(order.orderId);
  const seasonId = state.config?.seasonId || order.seasonId || "";
  const orderKeyPart = orderId.replace(/[^0-9A-Za-z]/g, "");
  const now = Date.now();
  const summary = state.summaries.get(orderId) || {};
  const isAddon = order.lastSubmissionMode === "addon";
  // После дозаказа текст остаётся про дозаказ, но карточка всегда показывает
  // весь актуальный заказ. Иначе покупатель видел только добавленные позиции.
  const visibleItems = Array.isArray(order.items) ? order.items : [];
  const visibleTotal = Number(order.total) || 0;
  const prepayment = Math.max(Number(summary.prepayment) || 0,0);
  const debt = Math.max(visibleTotal - prepayment,0);

  const publicOrder = {
    seasonId,
    orderId,
    name: order.name || "",
    pickup: order.pickup || "",
    createdAt: order.createdAt || new Date(now).toISOString(),
    itemCount: visibleItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0),
    varietyCount: visibleItems.length,
    total: visibleTotal,
    prepayment,
    debt,
    issued: summary.status === "issued",
    status: effectiveOrderStatus(summary),
    statusLabel: effectiveOrderStatusLabel(summary),
    items: visibleItems,
  };

  const messageBase = `${seasonId}_${orderKeyPart}`;

  const messages = [];

if (order.contactChannel === "chat") {
  messages.push(
    {
      messageId:
        `auto_client_${messageBase}`,
      orderId,
      sender: "client",
      type: "text",
      text:
        `${getChatGreeting()}! Направляю ${isAddon ? "дозаказ" : "заказ"} по семенам томатов для подтверждения и оплаты 🍅`,
      createdAt:
        new Date(now).toISOString(),
    },
    {
      messageId:
        `auto_order_${messageBase}`,
      orderId,
      sender: "client",
      type: "order_card",
      text: "",
      snapshot: publicOrder,
      createdAt:
        new Date(now + 1).toISOString(),
    },
    {
      messageId:
        `auto_seller_${messageBase}`,
      orderId,
      sender: "seller",
      type: "text",
      text:
        `${getChatGreeting()}! 🌱 Спасибо за ${isAddon ? "дозаказ" : "заказ"}.`,
      createdAt:
        new Date(
          now + CHAT_SELLER_DELAY
        ).toISOString(),
    },
    {
      messageId:
        `auto_payment_${messageBase}`,
      orderId,
      sender: "seller",
      type: "payment_card",
      text: "",
      snapshot: {
        amount: publicOrder.debt,
      },
      createdAt:
        new Date(
          now +
          CHAT_SELLER_DELAY +
          1
        ).toISOString(),
    }
  );
}

  return {
    localPending: true,
    order: publicOrder,
    summary: {
      ...summary,
      orderId,
      status: publicOrder.status,
      statusLabel: publicOrder.statusLabel,
      total: publicOrder.total,
      attachmentRemainingBytes: CHAT_ATTACHMENT_LIMIT,
    },

     messagesMode: "full",
  messages,
};
}

  async function fetchChatHistory(order, access, afterMessageId = "") {
    if (access.initialPayload) return access.initialPayload;
    return apiPost({
      action: "chat_history",
      orderId: order.orderId,
      chatToken: access.chatToken,
      afterMessageId,
    }, 20000);
  }

async function resumeOutboxForCurrentChat() {
  if (
    !state.current?.access?.chatToken ||
    !state.current?.payload
  ) {
    return;
  }

  const orderId =
    normalizeOrderId(
      state.current.order.orderId
    );

  let rows;

  try {
    rows =
      await readOutboxForOrder(orderId);
  } catch (error) {
    console.warn(
      "Не удалось прочитать outbox",
      error
    );
    return;
  }

  for (const row of rows) {
    // Пользователь за это время
    // мог закрыть другой чат.
    if (
      !state.current ||
      normalizeOrderId(
        state.current.order?.orderId
      ) !== orderId
    ) {
      return;
    }

    const request = {
      ...row.request,

      orderId:
        state.current.order.orderId,

      chatToken:
        state.current.access.chatToken,
    };

    const pendingId =
      `pending_${request.requestId}`;

    // Подтверждённое сообщение могло уже сохраниться локально,
    // а удаление outbox — не успеть до закрытия PWA.
    const locallyConfirmed =
      state.current.payload.messages.find(
        (message) =>
          message.localRequestId === request.requestId &&
          !message.delivery
      );

    if (locallyConfirmed) {
      try {
        const bridge = realtimeBridge();
        if (!bridge?.acknowledgeMessage) continue;
        await bridge.acknowledgeMessage({
          apiUrl: chatApiUrl(),
          orderId,
          chatToken: request.chatToken,
          messageId: locallyConfirmed.messageId,
          sender: "client",
        });
        await removeOutboxRequest(
          orderId,
          request.requestId
        );
      } catch (error) {
        console.warn(
          "Не удалось подтвердить архив сообщения; outbox сохранён",
          error
        );
      }
      continue;
    }

    let optimistic =
      state.current.payload.messages.find(
        (message) =>
          message.messageId ===
          pendingId
      );

    if (!optimistic) {
      optimistic =
        buildOptimisticMessage(
          request,
          row.createdAt
        );

      state.current.payload.messages.push(
        optimistic
      );
    } else {
      optimistic.retryRequest =
        request;
    }

    // Текст уже надёжно лежит в outbox, поэтому визуально
    // выглядит отправленным. Для вложений оставляем загрузку.
    optimistic.delivery =
      queuedDelivery(request);

    await cacheChat(
      orderId,
      state.current.payload
    );

    renderChatPayload(
      state.current.payload,
      true
    );

    await transmitOptimisticMessage(
      optimistic
    );
  }
}

  async function openOrderChat(orderId) {
    const order = findSavedOrder(orderId);
    if (!order) throw new Error("Сохранённый заказ не найден.");
    const normalizedOrderId = normalizeOrderId(order.orderId);
    const sameChat = state.current
      && normalizeOrderId(state.current.order?.orderId) === normalizedOrderId;
    const previousCurrent = sameChat ? state.current : null;
    const earlyAccessPromise = getAccess(order.orderId).catch(() => null);
    state.chatActivityAt = Date.now();
    stopChatPolling();

  if (state.sellerRevealTimer) {
  clearTimeout(state.sellerRevealTimer);
  state.sellerRevealTimer = 0;
  }

  if (!sameChat || state.preparingAttachment) clearPendingFile();
  state.current = {
  order,
  access: previousCurrent?.access || null,
  payload: previousCurrent?.payload || state.chatCache.get(orderKey(order.orderId))?.payload || null,
  sellerRevealAt: previousCurrent?.sellerRevealAt || 0,
  maxWarningDismissed: false,
  };
    updateChatSendButton();
    const openingChat = state.current;
    elements.chatTitle.textContent = `Чат по заказу ${normalizeOrderId(order.orderId)}`;
    elements.chatCustomer.textContent = order.name || "";
    elements.chatStatus.textContent = "";
    elements.chatStatus.className = "order-chat-status";
    elements.chatStatus.hidden = true;
    if (!sameChat) {
      elements.chatMessages.replaceChildren();
      delete elements.chatMessages.dataset.orderId;
    }
    elements.chatComposer.hidden = true;
    elements.quota.textContent = "";
    setChatError("");
    showChatLoading(!state.current.payload?.messages?.length);
    closeSavedOrders();
    showOverlay(elements.chatModal);
    clearUnreadLocally(normalizedOrderId, state.current.payload);
    let cached = state.current.payload || await readCachedChat(order.orderId);
    if (state.current !== openingChat) return;
    if (cached && Array.isArray(cached.messages)) {
      cached.messages = withoutPreActivationPaymentStatuses(cached.messages);
    }
    let cachedRendered = false;
    if (cached?.messages?.length) {
      // История и статус берутся из той же подтверждённой модели, что и превью.
      // Отправка остаётся закрытой до проверки существования заказа в Sheets.
      cached = applyLatestKnownOrderStatus(cached, normalizedOrderId);
      state.current.payload = cached;
      renderChatPayload(cached, !sameChat);
      cachedRendered = true;
      elements.chatComposer.hidden = true;
      const openingStatus = displayOrderStatus(normalizedOrderId, null);
      if (openingStatus && !openingStatus.statusUnavailable) {
        updateChatHeader({ ...order, ...openingStatus });
      } else {
        elements.chatStatus.textContent = "";
        elements.chatStatus.hidden = true;
      }
      showChatLoading(false);
    }
    const earlyAccess = await earlyAccessPromise;
    if (state.current !== openingChat) return;
    // Пустой кэш после MAX не должен подавлять красивый старт нового
    // внутреннего чата для только что созданного заказа или дозаказа.
    if (
      order.contactChannel === "chat" &&
      cached &&
      (!Array.isArray(cached.messages) || cached.messages.length === 0)
    ) cached = null;
    cached = applyLatestKnownOrderStatus(cached, normalizedOrderId);
    if (cached && Array.isArray(cached.messages)) {
  // Старый уже существующий чат открываем сразу, но статус оплаты берём
  // из самой свежей общей сводки, а не из устаревшего chat cache.
  state.current.payload = cached;
  if (!cachedRendered) renderChatPayload(cached, !sameChat);
  elements.chatComposer.hidden = true;
  showChatLoading(false);

} else if (
  order.contactChannel === "chat" &&
  (earlyAccess?.chatCreated === true || state.summaries.get(normalizedOrderId)?.isActive === true)
) {
  showChatLoading(true);
} else {
  // Новый чат: покупатель появляется сразу,
  // продавец — через 6 секунд.
  const pendingPayload = buildPendingInitialPayload(order);

  state.current.sellerRevealAt = Date.now() + CHAT_SELLER_DELAY;
  state.current.payload = pendingPayload;

  renderChatPayload(pendingPayload, true);
  showChatLoading(false);

  state.sellerRevealTimer = window.setTimeout(() => {
    state.sellerRevealTimer = 0;

    if (
      state.current !== openingChat
    ) {
      return;
    }

    state.current.sellerRevealAt = 0;

    if (state.current.payload) {
      renderChatPayload(state.current.payload, true);
    }
  }, CHAT_SELLER_DELAY);
}

    try {
      const currentAccess = state.current &&
        normalizeOrderId(state.current.order?.orderId) === normalizedOrderId
        ? state.current.access
        : null;
      // Even an existing token needs chat_activate after a new submission.
      // Skipping ensureChatAccess left addon chats inactive in Pult.
      const access = await ensureChatAccess(
        order,
        currentAccess?.chatToken ? currentAccess : earlyAccess,
      );
      if (state.current !== openingChat) return;
      const currentReadPayload = state.current &&
        normalizeOrderId(state.current.order?.orderId) === normalizedOrderId
        ? state.current.payload
        : null;
      void markChatReadSnapshot(
        normalizedOrderId,
        access.chatToken,
        access.initialPayload || currentReadPayload,
      );
      state.current.access = access;
      // Cached history may have rendered before the token arrived. Redraw only
      // then: otherwise a photo without src stays unchanged after history sync.
      if (state.current.payload && elements.chatMessages.querySelector('.chat-attachment-image:not([src])')) {
        delete elements.chatMessages.dataset.orderId;
        renderChatPayload(state.current.payload, false);
        elements.chatComposer.hidden = true;
      }
      scheduleChatPushPrompt({ ...access, orderId: order.orderId });

      // Cache-first only for a server-confirmed existing subscription and
      // complete cached messages. New activation/restore still uses Sheets.
      const wasRealtimeHealthy = isChatRealtimeHealthy(normalizedOrderId);
      const cacheCanOpen = !access.initialPayload && wasRealtimeHealthy &&
        !state.chatCatchupNeeded.has(orderKey(normalizedOrderId)) &&
        Boolean(cached?.messages?.length && !cached.localPending &&
          (access.chatCreated === true || cached.summary?.isActive === true));
      // Firebase connection never blocks the cached UI.
      void (access.chatCreated === true || state.summaries.get(normalizedOrderId)?.isActive === true
        ? ensureRealtimeOrder(order, access) : Promise.resolve(false)).then((connected) => {
        if (!connected || wasRealtimeHealthy) return;
        if (
          state.current === openingChat &&
          !elements.chatModal.hidden
        ) {
          const bridge = realtimeBridge();
          void bridge?.markRead({
            seasonId: state.config?.seasonId || "",
            orderId: normalizedOrderId,
            viewer: "client",
          }).catch((readError) => console.warn("Не удалось синхронизировать realtime-read", readError));
        }
      }).catch((realtimeError) => {
        console.warn("Firestore недоступен, оставлен резервный канал", realtimeError);
        if (state.current === openingChat) startChatPolling();
      });
      const payload = cacheCanOpen ? (state.current.payload || cached) : await refreshChatCache(order.orderId, access);
      if (state.current !== openingChat) return;
      if (cacheCanOpen) window.TomatoEconomy?.count("gas:chat_history_skipped");
      else {
        rememberChatAccessVerified(normalizedOrderId);
        state.draftAccessPrimed.add(orderKey(normalizedOrderId));
        if (payload && !payload.localPending && isChatRealtimeHealthy(normalizedOrderId)) state.chatCatchupNeeded.delete(orderKey(normalizedOrderId));
      }
      await showRefreshedChatIfOpen(order.orderId, payload, !cached?.messages?.length);
      if (state.current !== openingChat) return;
      // Start receiving before a potentially slow outbox retry. Warm chats
      // may have missed seller messages despite a nominally healthy listener.
      if (cacheCanOpen) activateChatPolling(true);
      else startChatPolling();
      await resumeOutboxForCurrentChat();
      if (state.current !== openingChat) return;

      setChatError("");
      startChatPolling();
    } catch (error) {
      if (state.current !== openingChat) return;
      if (error?.code === "ORDER_NOT_FOUND") {
        clearPendingFile();
        state.current = null;
        elements.chatMessages.replaceChildren();
        delete elements.chatMessages.dataset.orderId;
        elements.chatComposer.hidden = true;
        elements.chatStatus.textContent = "";
        elements.chatStatus.hidden = true;
        showChatLoading(false);
        setChatError("Заказ удалён из таблицы. Переписка недоступна.");
        return;
      }
      if (state.current?.payload?.messages?.length) {
        setChatError("Нет связи с сервером. Показана последняя сохранённая история.");
      } else {
        setChatError(error.message || "Не удалось открыть чат.");
      }
    } finally {
      if (state.current === openingChat) {
        showChatLoading(false);
        startChatPolling();
      }
    }
  }

  function closeOrderChat(refreshSummary = true) {
    stopChatPolling();
    state.pollFailures = 0;
    if (state.sellerRevealTimer) {
    clearTimeout(state.sellerRevealTimer);
    state.sellerRevealTimer = 0;
    }
    clearPendingFile();
    if (elements.maxWarning) elements.maxWarning.hidden = true;
    state.current = null;
    updateChatSendButton();
    state.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    state.objectUrls.clear();
    hideOverlay(elements.chatModal);
    if (typeof window.restoreCatalogAfterChat === "function") {
      window.restoreCatalogAfterChat();
    }
    if (refreshSummary) void refreshChatSummariesForView();
  }

  function updateChatHeader(order) {
  elements.chatTitle.textContent =
    `Чат по заказу ${normalizeOrderId(order.orderId)}`;

  elements.chatCustomer.textContent = order.name || "";

  const displayStatus = displayOrderStatus(order.orderId, order);
  const status = effectiveOrderStatus(displayStatus);
  const statusLabel = effectiveOrderStatusLabel(displayStatus);

  elements.chatStatus.textContent = statusLabel;
  elements.chatStatus.hidden = false;
  elements.chatStatus.className =
    displayStatus?.statusUnavailable || displayStatus?.statusPending
      ? "order-chat-status"
      : `order-chat-status ${statusClass(status)}`;
}

  function renderChatPayload(payload, scrollToEnd = false) {
    if (!payload?.order || !Array.isArray(payload.messages)) return;

    // Последняя страховка от гонки Firestore/chat_history:
    // перед КАЖДЫМ render принудительно возвращаем статус из chat_summaries.
    const authoritativeOrderId = normalizeOrderId(
      payload.order?.orderId || payload.summary?.orderId || state.current?.order?.orderId,
    );
    payload = applyLatestKnownOrderStatus(payload, authoritativeOrderId);

    const hasCustomerMessage = payload.messages.some((message) => message.sender === "client");
    const showMaxWarning = Boolean(
      (state.current?.order?.contactChannel === "max" || payload.summary?.contactChannel === "max") &&
      payload.summary?.isActive !== true &&
      !hasCustomerMessage &&
      !state.current?.maxWarningDismissed
    );
    if (elements.maxWarning) elements.maxWarning.hidden = !showMaxWarning;
    const orderId = normalizeOrderId(payload.order.orderId || state.current?.order?.orderId);
    const wasNearBottom = elements.chatMessages.scrollHeight - elements.chatMessages.scrollTop
      - elements.chatMessages.clientHeight < 90;
    const previousScrollTop = elements.chatMessages.scrollTop;
    updateChatHeader(payload.order);
    const visibleMessages = payload.messages.filter((message) => !(
    state.current?.sellerRevealAt &&
    Date.now() < state.current.sellerRevealAt &&
    message.sender === "seller"
    ));
    const newKeys = visibleMessages.map(chatMessageKey);
    const existingRows = Array.from(elements.chatMessages.querySelectorAll("[data-chat-message-key]"));
    const existingKeys = existingRows.map((row) => row.dataset.chatMessageKey);
    const canAppend = elements.chatMessages.dataset.orderId === orderId
      && existingKeys.length <= newKeys.length
      && existingKeys.every((key, index) => key === newKeys[index]
        && existingRows[index].dataset.chatMessageDate === chatDateKey(visibleMessages[index]?.createdAt));
    const messagesChanged = !canAppend || existingRows.length !== visibleMessages.length
      || existingRows.some((row, index) => (
        row.dataset.chatMessageSignature !== chatMessageSignature(visibleMessages[index])
      ));

    const appendMessage = (message, previousDate) => {
      const currentDate = chatDateKey(message.createdAt);
      if (currentDate && currentDate !== previousDate) {
        elements.chatMessages.appendChild(renderChatDateDivider(message.createdAt));
      }
      elements.chatMessages.appendChild(renderChatMessage(message));
      return currentDate || previousDate;
    };

    if (!canAppend) {
      elements.chatMessages.replaceChildren();
      let previousDate = "";
      visibleMessages.forEach((message) => { previousDate = appendMessage(message, previousDate); });
    } else {
      existingRows.forEach((row, index) => {
        const nextSignature = chatMessageSignature(visibleMessages[index]);
        if (row.dataset.chatMessageSignature !== nextSignature) {
          row.replaceWith(renderChatMessage(visibleMessages[index]));
        }
      });
      let previousDate = existingRows.length
        ? chatDateKey(visibleMessages[existingRows.length - 1]?.createdAt)
        : "";
      visibleMessages.slice(existingRows.length).forEach((message) => {
        previousDate = appendMessage(message, previousDate);
      });
    }
    elements.chatMessages.dataset.orderId = orderId;
    // The startup preview can render before access arrives. Do not offer a
    // send that sendComposerMessage would silently ignore without its token.
    elements.chatComposer.hidden = !state.current?.access?.chatToken;
    elements.chatComposer.style.display = elements.chatComposer.hidden ? "none" : "";
    updateQuota(payload);
    if (scrollToEnd || (wasNearBottom && messagesChanged)) {
      // A redraw before the next frame must not capture the opening position as zero.
      elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
      requestAnimationFrame(() => { elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight; });
    } else if (!canAppend) {
      requestAnimationFrame(() => { elements.chatMessages.scrollTop = previousScrollTop; });
    }
  }

  function renderChatMessage(message) {
    const row = document.createElement("div");
    row.className = `chat-message ${message.sender || "system"}`;
    row.dataset.chatMessageKey = chatMessageKey(message);
    row.dataset.chatMessageSignature = chatMessageSignature(message);
    row.dataset.chatMessageDate = chatDateKey(message.createdAt);
    if (message.type === "order_card") {
      row.appendChild(renderOrderCard(message));
      return row;
    }
    if (message.type === "payment_card") {
      row.appendChild(renderPaymentCard(message));
      return row;
    }
    if (message.type === "attachment") {
      row.appendChild(renderAttachmentCard(message));
      return row;
    }

    const bubble = document.createElement("div");
    bubble.className = "chat-message-bubble";
    if (message.sender === "client" || message.sender === "seller") {
      const role = document.createElement("b");
      role.className = "chat-role-label";
      role.textContent = message.sender === "seller" ? "Продавец" : "";
      bubble.appendChild(role);
    }
    const text = document.createElement("span");
    text.textContent = message.text || "";
    bubble.appendChild(text);
    if (message.delivery === "sending") {
      const delivery = document.createElement("small");
      delivery.className = "chat-message-time";
      delivery.textContent = "Отправляется…";
      bubble.appendChild(delivery);
    } else if (message.delivery === "error") {
      const delivery = document.createElement("small");
      delivery.className = "chat-message-time";
      delivery.textContent = "Не отправлено";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "chat-attachment-action";
      retry.textContent = "Повторить";
      retry.addEventListener("click", () => void retryOptimisticMessage(message));
      bubble.append(delivery, retry);
    } else {
      appendMessageTime(bubble, message.createdAt);
    }
    row.appendChild(bubble);
    return row;
  }

  function appendMessageTime(container, value) {
    const time = document.createElement("small");
    time.className = "chat-message-time";
    time.textContent = formatChatTime(value);
    container.appendChild(time);
  }

  function renderOrderCard(message) {
    const snapshot = message.snapshot || {};
    const card = document.createElement("button");
    card.type = "button";
    card.className = "chat-structured-card chat-order-card";

    const label = document.createElement("span");
    label.className = "chat-order-title";
    label.textContent = `Заказ ${snapshot.orderId || message.orderId || ""}`;

    const customer = document.createElement("span");
    customer.className = "chat-order-customer";
    customer.textContent = [snapshot.name, snapshot.pickup]
      .map((value) => String(value || "").trim())
      .filter(Boolean)
      .join(" · ");

    const summary = document.createElement("span");
    summary.className = "chat-order-summary";
    const packages = Number(snapshot.itemCount) || 0;
    summary.textContent = `Сумма: ${Number(snapshot.total || 0).toLocaleString("ru-RU")} ₽ · Кол-во: ${packages} п`;

    const action = document.createElement("span");
    action.className = "chat-order-action";
    const actionLabel = document.createElement("span");
    actionLabel.textContent = "Открыть заказ";
    const chevron = document.createElement("b");
    chevron.textContent = "›";
    chevron.setAttribute("aria-hidden", "true");
    action.append(actionLabel, chevron);

    card.addEventListener("click", () => {
      const order = findSavedOrder(snapshot.orderId || message.orderId);
      if (!order) return;
      stopChatPolling();
      window.returnToOrderChatId_ = normalizeOrderId(order.orderId);
      hideOverlay(elements.chatModal);
      openSavedOrderCard(order);
    });

    card.append(label);
    if (customer.textContent) card.append(customer);
    card.append(summary, action);
    appendMessageTime(card, message.createdAt);
    return card;
  }

  function renderPaymentCard(message) {
    const snapshot = message.snapshot || {};
    const card = document.createElement("article");
    card.className = "chat-structured-card chat-payment-card";
    const label = document.createElement("span");
    label.textContent = "К ОПЛАТЕ";
    const amount = document.createElement("strong");
    amount.textContent = `${Number(snapshot.amount || 0).toLocaleString("ru-RU")} ₽`;
    const details = document.createElement("div");
    details.className = "chat-payment-details";
    const addDetail = (labelText, valueText, tone = "") => {
      if (!valueText) return;
      const row = document.createElement("div");
      row.className = `chat-payment-detail${tone ? ` ${tone}` : ""}`;
      const label = document.createElement("span");
      label.textContent = labelText;
      const value = document.createElement("b");
      value.textContent = valueText;
      row.append(label, value);
      details.appendChild(row);
    };
    const paymentDigitsRaw = String(CHAT_PAYMENT.sbpPhone || "").replace(/\D/g, "");
    const paymentDigits = paymentDigitsRaw.length === 10
      ? `7${paymentDigitsRaw}`
      : paymentDigitsRaw.length === 11 && paymentDigitsRaw.startsWith("8")
        ? `7${paymentDigitsRaw.slice(1)}`
        : paymentDigitsRaw;
    const paymentPhone = paymentDigits ? `+${paymentDigits}` : "";
    addDetail("СБП", paymentPhone);

// Банки с логотипами
const bankRow = document.createElement("div");
bankRow.className = "chat-payment-detail";

const bankLabel = document.createElement("span");
bankLabel.textContent = "Банк";

const bankValue = document.createElement("div");
bankValue.className = "chat-payment-banks";

CHAT_PAYMENT.banks.forEach((bank) => {
  const bankItem = document.createElement("div");
  bankItem.className = "chat-payment-bank-item";

  const logo = document.createElement("img");
  logo.src = bank.logo;
  logo.alt = "";
  logo.className = "chat-payment-bank-logo";
  logo.setAttribute("aria-hidden", "true");

  const name = document.createElement("b");
  name.textContent = bank.name;

  bankItem.append(logo, name);
  bankValue.appendChild(bankItem);
});

bankRow.append(bankLabel, bankValue);
details.appendChild(bankRow);

addDetail("Получатель", CHAT_PAYMENT.recipient);
addDetail("Важно", CHAT_PAYMENT.paymentText, "note");
    if (!details.childElementCount) addDetail("Реквизиты", "Ещё не заполнены продавцом.");
    card.append(label, amount, details);
    if (paymentPhone) {
      const copy = document.createElement("button");
      copy.type = "button";
      copy.className = "chat-copy-phone";
      copy.textContent = "Скопировать номер СБП";
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(paymentPhone);
          copy.textContent = "✓ Скопировано";
          setTimeout(() => { copy.textContent = "Скопировать номер СБП"; }, 1600);
        } catch {
          showToast("Не удалось скопировать номер");
        }
      });
      card.appendChild(copy);
    }
    appendMessageTime(card, message.createdAt);
    return card;
  }

  function renderAttachmentCard(message) {
  const attachment = message.attachment || {};
  const card = document.createElement("article");
  card.className = "chat-structured-card chat-attachment-card";

  const isImage = String(attachment.mime || "").startsWith("image/");
  const isPdf = attachment.mime === "application/pdf";

  /* =========================
     PDF
     ========================= */
  if (isPdf) {
    card.classList.add("chat-pdf-card");

    const pdfRow = document.createElement("button");
    pdfRow.type = "button";
    pdfRow.className = "chat-pdf-row";

    const pdfBadge = document.createElement("span");
    pdfBadge.className = "chat-pdf-badge";
    pdfBadge.textContent = "PDF";

    const pdfName = document.createElement("span");
    pdfName.className = "chat-pdf-name";
    pdfName.textContent = attachment.fileName || "Документ.pdf";

    pdfRow.append(pdfBadge, pdfName);
    if (message.text) {
      const caption = document.createElement("small");
      caption.className = "chat-attachment-caption";
      caption.textContent = message.text;
      card.appendChild(caption);
    }
    card.appendChild(pdfRow);

    /* PDF ещё отправляется */
    if (message.delivery === "sending") {
      pdfRow.disabled = true;

      const pending = document.createElement("small");
      pending.className = "chat-pdf-status";
      pending.textContent = "Загружается…";

      card.appendChild(pending);
      return card;
    }

    /* Ошибка отправки */
    if (message.delivery === "error") {
      pdfRow.disabled = true;

      const failed = document.createElement("small");
      failed.className = "chat-pdf-status error";
      failed.textContent = "Не отправлено";

      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "chat-pdf-retry";
      retry.textContent = "Повторить";

      retry.addEventListener("click", () => {
        void retryOptimisticMessage(message);
      });

      card.append(failed, retry);
      return card;
    }

    /* Обычный загруженный PDF */
    pdfRow.addEventListener("click", async () => {
      if (!attachment.attachmentId) return;

      pdfRow.disabled = true;

      try {
        const blob = await fetchCurrentAttachment(
          attachment.attachmentId
        );

        const url = URL.createObjectURL(blob);
        state.objectUrls.add(url);

        window.open(url, "_blank", "noopener");
      } catch (error) {
        setChatError(
          error.message || "Не удалось открыть PDF."
        );
      } finally {
        pdfRow.disabled = false;
      }
    });

    appendMessageTime(card, message.createdAt);

    return card;
  }

  /* =========================
     ИЗОБРАЖЕНИЯ
     ========================= */

  if (isImage) {
  const image = document.createElement("img");
  image.className = "chat-attachment-image";
  image.alt = "Фото";
  image.loading = "lazy";

  if (message.text) {
    const caption = document.createElement("small");
    caption.className = "chat-attachment-caption";
    caption.textContent = message.text;
    card.appendChild(caption);
  }
  card.appendChild(image);

  // Если фото только что отправили —
  // показываем локальное превью мгновенно.
  if (attachment.localBase64) {
    image.src =
      `data:${attachment.mime};base64,${attachment.localBase64}`;
  }

  // Если локального превью уже нет,
  // например после повторного открытия чата,
  // загружаем изображение с сервера.
  else if (
  attachment.attachmentId &&
  message.delivery !== "sending" &&
  state.current?.access?.chatToken
) {
    const cacheKey = `${String(state.config?.seasonId || state.current?.order?.seasonId || "")}|${normalizeOrderId(state.current.order.orderId)}|${state.current.access.chatToken}|${attachment.attachmentId}`;
    const cachedBlob = state.attachmentBlobs.get(cacheKey);
    if (cachedBlob) {
      const url = URL.createObjectURL(cachedBlob);
      state.objectUrls.add(url);
      image.src = url;
      image.dataset.loaded = "1";
    } else {
    const load = async () => {
      if (image.dataset.loaded) return;
      image.dataset.loaded = "1";

      try {
        const blob = await fetchCurrentAttachment(
          attachment.attachmentId
        );

        const url = URL.createObjectURL(blob);
        state.objectUrls.add(url);

        image.src = url;
      } catch (error) {
        image.alt =
          error.message || "Не удалось загрузить изображение";
      }
    };

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) {
            return;
          }

          observer.disconnect();
          void load();
        },
        {
          root: elements.chatMessages,
          rootMargin: "80px"
        }
      );

      observer.observe(image);
    } else {
      void load();
    }
    }
  }

  // Нажатие по готовой фотографии
  image.addEventListener("click", () => {
    if (image.src) {
      window.open(image.src, "_blank", "noopener");
    }
  });

  // Пока отправляется
  if (message.delivery === "sending") {
    const pending = document.createElement("small");
    pending.className = "chat-image-status";
    pending.textContent = "Загружается…";

    card.appendChild(pending);

    return card;
  }

  // Ошибка
  if (message.delivery === "error") {
    const failed = document.createElement("small");
    failed.className = "chat-image-status error";
    failed.textContent = "Не отправлено";

    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "chat-pdf-retry";
    retry.textContent = "Повторить";

    retry.addEventListener("click", () => {
      void retryOptimisticMessage(message);
    });

    card.append(failed, retry);

    return card;
  }

  appendMessageTime(card, message.createdAt);

  return card;
}

return card;
}

  function formatBytes(value) {
    const bytes = Number(value) || 0;
    return bytes >= 1024 ? `${Math.round(bytes / 1024)} КБ` : `${bytes} Б`;
  }

  function attachmentRemainingForPayload(payload) {
    const seen = new Set();
    let usedBytes = 0;
    (payload?.messages || []).forEach((message) => {
      const attachment = message.type === "attachment" ? message.attachment : null;
      const id = String(attachment?.attachmentId || message.attachmentId || "");
      if (!id || seen.has(id)) return;
      seen.add(id);
      usedBytes += Math.max(0, Number(attachment?.sizeBytes) || 0);
    });
    const historyRemaining = Math.max(0, CHAT_ATTACHMENT_LIMIT - usedBytes);
    const rawServerRemaining = payload?.summary?.attachmentRemainingBytes;
    const serverRemaining = (typeof rawServerRemaining === "number"
      || (typeof rawServerRemaining === "string" && rawServerRemaining.trim() !== ""))
      ? Number(rawServerRemaining) : NaN;
    return Number.isFinite(serverRemaining)
      ? Math.min(Math.max(0, serverRemaining), historyRemaining)
      : historyRemaining;
  }

  function updateQuota(payload) {
    const safeRemaining = attachmentRemainingForPayload(payload);
    elements.quota.textContent = `Для вложений осталось ${formatBytes(safeRemaining)}`;
    const disabled = safeRemaining <= 0;
    const attachControl = elements.chatAttachButton || document.querySelector(".order-chat-attach");
    attachControl?.classList.toggle("disabled", disabled);
    if (elements.chatAttachButton) elements.chatAttachButton.disabled = disabled;
    elements.chatFile.disabled = disabled;
  }

  function rememberAttachmentBlob(key, blob) {
    state.attachmentBlobs.delete(key);
    state.attachmentBlobs.set(key, blob);
    if (state.attachmentBlobs.size > CHAT_ATTACHMENT_CACHE_MAX) {
      state.attachmentBlobs.delete(state.attachmentBlobs.keys().next().value);
    }
  }

  async function persistAttachmentBlob(key, blob) {
    try {
      await dbPut("attachments", { key, blob, sizeBytes: blob.size, savedAt: Date.now() });
      const entries = await dbGetAll("attachments");
      let bytes = entries.reduce((sum, entry) => sum + (Number(entry.sizeBytes) || 0), 0);
      const oldest = entries.sort((a, b) => (Number(a.savedAt) || 0) - (Number(b.savedAt) || 0));
      while (oldest.length > CHAT_ATTACHMENT_CACHE_MAX || bytes > 12 * 1024 * 1024) {
        const entry = oldest.shift();
        if (!entry) break;
        bytes -= Number(entry.sizeBytes) || 0;
        await dbDelete("attachments", entry.key);
      }
    } catch (error) {
      console.warn("Не удалось сохранить вложение на устройстве", error);
    }
  }

  async function fetchCurrentAttachment(attachmentId) {
  const current = state.current;

  const orderId = current?.order?.orderId;
  const chatToken = current?.access?.chatToken;

  if (!orderId || !chatToken || !attachmentId) {
    throw new Error("Нет доступа к вложению.");
  }

  const seasonId = String(state.config?.seasonId || current?.order?.seasonId || "");
  const cacheKey = `${seasonId}|${normalizeOrderId(orderId)}|${chatToken}|${attachmentId}`;
  const cached = state.attachmentBlobs.get(cacheKey);
  if (cached) {
    rememberAttachmentBlob(cacheKey, cached);
    return cached;
  }
  if (state.attachmentFetches.has(cacheKey)) {
    return state.attachmentFetches.get(cacheKey);
  }

  const request = (async () => {
    const stored = await dbGet("attachments", cacheKey).catch(() => null);
    if (stored?.blob instanceof Blob) {
      rememberAttachmentBlob(cacheKey, stored.blob);
      return stored.blob;
    }
    const result = await apiPost({
      action: "chat_attachment",
      orderId,
      chatToken,
      attachmentId,
    }, 25000);

    const attachment = result?.attachment;
    if (!attachment?.base64) throw new Error("Изображение не получено.");

    const binary = atob(attachment.base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) {
      bytes[index] = binary.charCodeAt(index);
    }
    const blob = new Blob([bytes], { type: attachment.mime || "application/octet-stream" });
    if (seasonId === String(state.config?.seasonId || current?.order?.seasonId || "")) {
      rememberAttachmentBlob(cacheKey, blob);
      void persistAttachmentBlob(cacheKey, blob);
    }
    return blob;
  })();
  state.attachmentFetches.set(cacheKey, request);
  try {
    return await request;
  } finally {
    state.attachmentFetches.delete(cacheKey);
  }
}

  async function markChatReadSnapshot(orderIdValue, chatToken, payload = null) {
    const orderId = normalizeOrderId(orderIdValue);
    if (!orderId || !chatToken) return;
    const unreadBefore = Number(payload?.summary?.unread || 0);
    clearUnreadLocally(orderId, payload);
    const existingState = state.readStates.get(orderId) || {};
    const readUid = state.access.get(orderKey(orderId))?.firebaseUid || "";
    const confirmedMessages = Array.isArray(payload?.messages) ? payload.messages : [];
    const readKey = readUid && confirmedMessages.length && confirmedMessages.every(m => m.messageId && !m.delivery && !m.awaitingServerEcho)
      ? JSON.stringify([readUid, confirmedMessages.map(m => String(m.messageId)).sort(), payload?.summary?.lastAt || ""]) : "";
    if (existingState.promise) return existingState.promise;
    if (unreadBefore <= 0 && readKey && existingState.confirmedReadKey === readKey && isChatRealtimeHealthy(orderId)) {
      window.TomatoEconomy?.count("gas:chat_read_skipped");
      return;
    }
    const bridge = realtimeBridge();
    const hadRealtime = state.realtimeReady.has(orderKey(orderId)) && Boolean(bridge);
    const realtimeRequest = hadRealtime
      ? bridge.markRead({
          seasonId: state.config?.seasonId || "",
          orderId,
          viewer: "client",
        })
      : Promise.resolve();
    const durableRead = async () => {
      let lastError = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          return await apiPost({
            action: "chat_read",
            orderId,
            chatToken,
            viewer: "customer",
          }, 45000);
        } catch (error) {
          lastError = error;
          if (attempt === 0) {
            await new Promise((resolve) => window.setTimeout(resolve,2500));
          }
        }
      }
      throw lastError;
    };
    // Firestore и долговечная отметка Sheets независимы. Медленный Apps Script
    // больше не удерживает сводку, статус заказа или счётчик интерфейса.
    const request = Promise.allSettled([realtimeRequest,durableRead()])
      .then((results) => {
        if (readKey && hadRealtime && results.every(result => result.status === "fulfilled")) {
          const latest = state.readStates.get(orderId);
          if (latest?.promise === request) state.readStates.set(orderId, { ...latest, confirmedReadKey: readKey });
        }
        if (results.every((result) => result.status === "rejected")) {
          console.warn("Не удалось подтвердить отметку чата прочитанным");
        } else if (results[1]?.status === "rejected") {
          console.warn("Архивная отметка прочтения будет повторена при следующем открытии чата");
        }
      })
      .finally(() => {
        const latest = state.readStates.get(orderId);
        if (latest?.promise === request) state.readStates.set(orderId, { ...latest, promise: null });
      });
    state.readStates.set(orderId, { ...existingState, promise: request });
    return request;
  }

  function isChatRealtimeHealthy(orderId) {
    return navigator.onLine !== false && state.realtimeReady.has(orderKey(orderId))
      && realtimeBridge()?.isHealthy?.(state.config?.seasonId || "", orderId) === true;
  }

  function startChatPolling() {
    const current = state.current;
    if (!current?.access?.chatToken || document.hidden || elements.chatModal.hidden || navigator.onLine === false) {
      stopChatPolling();
      return;
    }
    if (current.archivePollInFlight) return;
    const recentlyActive = Date.now() - state.chatActivityAt < CHAT_POLL_FAST_WINDOW;
    const healthy = isChatRealtimeHealthy(current.order?.orderId);
    const interval = healthy ? CHAT_ARCHIVE_WATCHDOG_INTERVAL
      : recentlyActive ? CHAT_POLL_FAST_INTERVAL : CHAT_POLL_IDLE_INTERVAL;
    const due = Date.now() + interval;
    // Typing, incoming snapshots and repeated healthy events must not postpone
    // a scheduled archive check indefinitely. A faster fallback may advance it.
    if (state.pollTimer && state.pollDueAt <= due) return;
    stopChatPolling();
    state.pollDueAt = due;
    state.pollTimer = window.setTimeout(() => {
      state.pollTimer = 0;
      state.pollDueAt = 0;
      if (state.current === current) void pollCurrentChat();
    }, interval);
  }

  function activateChatPolling(refreshNow = false) {
    state.chatActivityAt = Date.now();
    const current = state.current;
    if (!current?.access?.chatToken || document.hidden || elements.chatModal.hidden || navigator.onLine === false) return;
    const orderId = current.order?.orderId;
    const checkedAt = state.chatHistoryCheckedAt.get(orderKey(orderId)) || 0;
    if (refreshNow && (!isChatRealtimeHealthy(orderId) || Date.now() - checkedAt >= CHAT_ARCHIVE_WATCHDOG_INTERVAL)) {
      void pollCurrentChat(true);
    } else {
      startChatPolling();
    }
  }

  function stopChatPolling() {
    if (state.pollTimer) clearTimeout(state.pollTimer);
    state.pollTimer = 0;
    state.pollDueAt = 0;
  }

  async function pollCurrentChat(forceCatchup = false) {
    if (!state.current?.access?.chatToken || document.hidden || elements.chatModal.hidden || navigator.onLine === false) return;
    const pollingChat = state.current;
    if (pollingChat.archivePollInFlight) return;
    const orderId = pollingChat.order.orderId;
    stopChatPolling();
    pollingChat.archivePollInFlight = true;
    try {
      // Always read the confirmed Sheets archive cursor, including while the
      // SDK reports healthy. No Push or Firestore operation is required.
      window.TomatoEconomy?.count("gas:chat_archive_watchdog");
      const payload = await refreshChatCache(orderId, pollingChat.access);
      if (state.current !== pollingChat || document.hidden || elements.chatModal.hidden) return;
      await showRefreshedChatIfOpen(orderId, payload, false);
      if (state.current !== pollingChat) return;
      state.pollFailures = 0;
      if (payload) state.chatCatchupNeeded.delete(orderKey(orderId));
      setChatError("");
    } catch (error) {
      if (state.current !== pollingChat) return;
      if (forceCatchup === true) state.chatCatchupNeeded.add(orderKey(orderId));
      if (error?.code === "ORDER_NOT_FOUND") {
        clearPendingFile();
        state.current = null;
        elements.chatMessages.replaceChildren();
        delete elements.chatMessages.dataset.orderId;
        elements.chatComposer.hidden = true;
        elements.chatStatus.textContent = "";
        elements.chatStatus.hidden = true;
        showChatLoading(false);
        setChatError("Заказ удалён из таблицы. Переписка недоступна.");
        return;
      }
      state.pollFailures += 1;
      if (state.pollFailures >= 3) {
        console.warn("Обновление чата отложено", error);
        setChatError("Связь нестабильна. Показаны сохранённые сообщения; обновление продолжится автоматически.");
      }
    } finally {
      pollingChat.archivePollInFlight = false;
      if (state.current === pollingChat) startChatPolling();
    }
  }

  function refreshChatFromPush(orderId, messageId) {
    const current = state.current;
    if (!messageId || !isChatRealtimeHealthy(orderId)) {
      activateChatPolling(true);
      return;
    }
    const alreadyReceived = (id) => current.payload?.messages?.some((message) =>
      message.messageId === id && !message.delivery);
    if (alreadyReceived(messageId)) return;
    const pending = state.chatPushCatchup;
    if (pending?.chat === current) {
      pending.ids.add(messageId);
      return;
    }
    if (pending) clearTimeout(pending.timer);
    const batch = { chat: current, ids: new Set([messageId]), timer: 0 };
    state.chatPushCatchup = batch;
    // Allow ordinary realtime delivery to arrive first. Only an observed
    // missing message triggers one archive read for this batch.
    batch.timer = window.setTimeout(() => {
      state.chatPushCatchup = null;
      if (state.current !== current || [...batch.ids].every(alreadyReceived)) return;
      if (document.hidden || navigator.onLine === false) {
        state.chatCatchupNeeded.add(orderKey(orderId));
        return;
      }
      void pollCurrentChat(true);
    }, 1800);
  }

  function clearPendingFile() {
    const preparation = state.preparingAttachment;
    if (preparation) {
      state.preparingAttachment = null;
      clearTimeout(preparation.timer);
      preparation.controller.abort();
    }
    state.pendingFile = null;
    elements.chatFile.value = "";
    elements.chatFilePreview.hidden = true;
    elements.chatFileName.textContent = "";
    updateChatSendButton();
  }

  function updateChatSendButton() {
    elements.sendChat.disabled = Boolean(
      state.preparingAttachment || state.sendingAttachments > 0 || state.current?.sendBlocked
    );
  }

  function attachmentAbortError(signal) {
    return new Error(signal?.reason?.message || "Подготовка файла прервана. Попробуйте ещё раз.");
  }

  function waitForAttachmentStep(promise, signal, disposeLate) {
    if (!signal) return Promise.resolve(promise);
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (callback, value) => {
        if (settled) return false;
        settled = true;
        signal.removeEventListener("abort", onAbort);
        callback(value);
        return true;
      };
      const onAbort = () => finish(reject, attachmentAbortError(signal));
      signal.addEventListener("abort", onAbort, { once: true });
      if (signal.aborted) onAbort();
      Promise.resolve(promise).then(value => {
        if (!finish(resolve, value) && disposeLate) {
          try { disposeLate(value); } catch { /* The canceled file is no longer needed. */ }
        }
      }, error => finish(reject, error));
    });
  }

  async function fileToBase64(blob, signal) {
    const bytes = new Uint8Array(await waitForAttachmentStep(blob.arrayBuffer(), signal));
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return btoa(binary);
  }

  async function canvasToWebp(canvas, quality, signal) {
    return waitForAttachmentStep(new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality)), signal);
  }

  async function decodeChatImage(file, signal) {
    try {
      const bitmap = await waitForAttachmentStep(
        createImageBitmap(file, { imageOrientation: "from-image" }), signal, late => late.close?.()
      );
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close?.(),
      };
    } catch (bitmapError) {
      if (signal?.aborted) throw attachmentAbortError(signal);
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.decoding = "async";
      const close = () => {
        image.onload = null;
        image.onerror = null;
        image.removeAttribute("src");
        URL.revokeObjectURL(objectUrl);
      };
      try {
        await waitForAttachmentStep(new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = () => reject(bitmapError || new Error("IMAGE_DECODE_FAILED"));
          image.src = objectUrl;
        }), signal);
        return {
          source: image,
          width: image.naturalWidth,
          height: image.naturalHeight,
          close,
        };
      } catch (error) {
        close();
        throw error;
      } finally {
        image.onload = null;
        image.onerror = null;
      }
    }
  }

  async function prepareImageAttachment(file, signal, sourceMime = file.type.toLowerCase()) {
    if (
      file.size <= CHAT_ATTACHMENT_LIMIT
      && /^(image\/(?:jpeg|png|webp))$/i.test(sourceMime)
    ) {
      return {
        mime: sourceMime,
        fileName: file.name || "Изображение",
        sizeBytes: file.size,
        base64: await fileToBase64(file, signal),
      };
    }
    let decoded;
    try {
      const source = sourceMime && sourceMime !== file.type.toLowerCase()
        ? file.slice(0, file.size, sourceMime) : file;
      decoded = await decodeChatImage(source, signal);
    } catch {
      if (signal?.aborted) throw attachmentAbortError(signal);
      throw new Error("Не удалось открыть изображение. Для HEIC отправьте скриншот или сохраните файл как JPG/PNG.");
    }
    let canvas = null;
    try {
    if (signal?.aborted) throw attachmentAbortError(signal);
    let width = decoded.width;
    let height = decoded.height;
    const maxSide = 1600;
    if (Math.max(width, height) > maxSide) {
      const ratio = maxSide / Math.max(width, height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }
    canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Не удалось обработать фото. Попробуйте отправить скриншот.");
    let quality = 0.84;
    let blob = null;
    for (let attempt = 0; attempt < 10; attempt++) {
      canvas.width = width;
      canvas.height = height;
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(decoded.source, 0, 0, width, height);
      blob = await canvasToWebp(canvas, quality, signal);
      if (blob && blob.size <= CHAT_TARGET_IMAGE_BYTES) break;
      if (quality > 0.54) quality -= 0.08;
      else {
        width = Math.max(640, Math.round(width * 0.84));
        height = Math.max(400, Math.round(height * 0.84));
      }
    }
    if (!blob || blob.size > CHAT_ATTACHMENT_LIMIT) {
      throw new Error("Не удалось уменьшить изображение до 1 МБ.");
    }
    const mime = String(blob.type || "image/webp").toLowerCase();
    if (!/^(image\/(?:jpeg|png|webp))$/.test(mime)) {
      throw new Error("Не удалось обработать фото. Попробуйте отправить скриншот.");
    }
    const extension = mime === "image/png" ? "png" : mime === "image/jpeg" ? "jpg" : "webp";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "Изображение";
    return {
      mime,
      fileName: `${baseName}.${extension}`,
      sizeBytes: blob.size,
      base64: await fileToBase64(blob, signal),
    };
    } finally {
      try { decoded.close(); } finally {
        if (canvas) {
          canvas.width = 0;
          canvas.height = 0;
        }
      }
    }
  }

  async function resolveChatAttachmentMime(file, signal) {
    const reported = String(file.type || "").toLowerCase();
    if (reported === "application/pdf" || reported.startsWith("image/")) return reported;

    // Some mobile file pickers return no MIME or application/octet-stream.
    // Recognize only supported file signatures, never trust a filename alone.
    const header = new Uint8Array(await waitForAttachmentStep(file.slice(0, 12).arrayBuffer(), signal));
    const matches = (offset, bytes) => bytes.every((byte, index) => header[offset + index] === byte);
    if (matches(0, [0xff, 0xd8, 0xff])) return "image/jpeg";
    if (matches(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
    if (matches(0, [0x52, 0x49, 0x46, 0x46]) && matches(8, [0x57, 0x45, 0x42, 0x50])) return "image/webp";
    if (matches(0, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
    return reported;
  }

  async function prepareAttachment(file, signal) {
    const mime = await resolveChatAttachmentMime(file, signal);
    if (mime === "application/pdf") {
      if (file.size > CHAT_ATTACHMENT_LIMIT) {
        throw new Error("Файл слишком большой. Максимальный размер — 1 МБ.");
      }
      return {
        mime: "application/pdf",
        fileName: file.name || "Чек.pdf",
        sizeBytes: file.size,
        base64: await fileToBase64(file, signal),
      };
    }
    if (mime.startsWith("image/") || /\.(heic|heif)$/i.test(file.name)) {
      return prepareImageAttachment(file, signal, mime);
    }
    throw new Error("Можно отправить JPG, PNG, WebP, поддерживаемый HEIC или PDF.");
  }

  async function selectChatFile(file) {
    if (!file || !state.current?.access?.chatToken || elements.chatComposer.hidden ||
        elements.chatFile.disabled || elements.sendChat.disabled || state.preparingAttachment) return;
    const preparation = { chat: state.current, controller: new AbortController(), timer: 0 };
    state.preparingAttachment = preparation;
    state.pendingFile = null;
    setChatError("");
    elements.chatFilePreview.hidden = false;
    elements.chatFileName.textContent = "Подготавливаем файл…";
    updateChatSendButton();
    preparation.timer = setTimeout(() => preparation.controller.abort(
      new Error("Подготовка файла заняла слишком много времени. Попробуйте отправить скриншот чека.")
    ), CHAT_ATTACHMENT_PREPARE_TIMEOUT_MS);
    const isCurrent = () => state.preparingAttachment === preparation && state.current === preparation.chat;
    try {
      const signal = preparation.controller.signal;
      const prepared = await waitForAttachmentStep(prepareAttachment(file, signal), signal);
      if (!isCurrent()) return;
      const remaining = attachmentRemainingForPayload(state.current?.payload);
      if (prepared.sizeBytes > remaining) {
        throw new Error("Для этого файла не хватает оставшегося места в чате.");
      }
      state.pendingFile = prepared;
      elements.chatFileName.textContent = `${prepared.fileName} · ${formatBytes(prepared.sizeBytes)}`;
    } catch (error) {
      if (!isCurrent()) return;
      clearPendingFile();
      setChatError(error.message || "Не удалось подготовить файл.");
    } finally {
      clearTimeout(preparation.timer);
      if (state.preparingAttachment === preparation) {
        state.preparingAttachment = null;
        updateChatSendButton();
      }
    }
  }

  function openChatFilePicker() {
    const input = elements.chatFile;
    if (!input || input.disabled || elements.chatComposer.hidden || !state.current?.access?.chatToken) return;

    // Keep the picker invocation inside the actual button's user gesture.
    // Older browsers may only implement the native input click activation.
    try {
      if (typeof input.showPicker === "function") {
        input.showPicker();
        return;
      }
    } catch { /* Try the legacy native activation in the same click. */ }
    try {
      input.click();
    } catch {
      setChatError("Не удалось открыть выбор файла. Попробуйте открыть Каталог в обычном браузере.");
    }
  }

  function pasteChatImage(event) {
    const clipboard = event.clipboardData;
    if (!clipboard) return;
    let image = null;
    for (const item of Array.from(clipboard.items || [])) {
      if (item.kind !== "file" || !item.type.startsWith("image/")) continue;
      image = item.getAsFile();
      if (image) break;
    }
    image ||= Array.from(clipboard.files || []).find(file => file.type.startsWith("image/")) || null;
    if (!image) return;
    event.preventDefault();
    void selectChatFile(image);
  }

  function buildOptimisticMessage(
  request,
  createdAt = new Date().toISOString()
) {
  return {
    messageId:
      `pending_${request.requestId}`,

    orderId: request.orderId,
    sender: "client",

    type: request.attachment
      ? "attachment"
      : "text",

    text: request.text || "",

    attachment: request.attachment
      ? {
          attachmentId: "",
          mime: request.attachment.mime,
          fileName:
            request.attachment.fileName,
          sizeBytes:
            request.attachment.sizeBytes,

          localBase64:
            request.attachment.mime
              .startsWith("image/")
              ? request.attachment.base64
              : "",
        }
      : null,

    createdAt,
    delivery: "sending",
    localRequestId: request.requestId,
    clientMessageId: request.clientMessageId || request.requestId,
    retryRequest: request,
  };
}

function queuedDelivery(request) {
  return request?.attachment
    ? "sending"
    : "queued";
}

  async function sendComposerMessage(event) {
  event.preventDefault();

  if (
    !state.current?.access?.chatToken || state.preparingAttachment ||
    state.sendingAttachments > 0 || state.current?.sendBlocked
  ) {
    return;
  }

  activateChatPolling(false);

  const text =
    elements.chatInput.value.trim();

  if (!text && !state.pendingFile) {
    return;
  }

  const clientMessageId = randomMessageId();
  const request = {
    action: "chat_send",
    orderId:
      state.current.order.orderId,

    chatToken:
      state.current.access.chatToken,

    requestId: clientMessageId,
    clientMessageId,

    text,
    attachment: state.pendingFile,
  };

  const payload = state.current.payload;

  const optimistic =
    buildOptimisticMessage(request);

  payload.messages.push(
    optimistic
  );

  // Вложение показывает превью и загрузку сразу.
  // Текст впервые рисуем уже после записи в outbox,
  // поэтому пользователь не видит промежуточный статус.
  if (request.attachment) {
    renderChatPayload(
      payload,
      true
    );
  }

  elements.chatInput.value = "";
  clearPendingFile();

  // ВАЖНО: сначала сохраняем сообщение локально,
  // только потом считаем текст визуально отправленным
  // и запускаем реальную отправку в фоне.
  try {
    await saveOutboxRequest(
      request,
      optimistic.createdAt
    );
  } catch (error) {
    console.warn(
      "Не удалось сохранить сообщение в outbox",
      error
    );

    optimistic.delivery = "error";
    await cacheChat(
      request.orderId,
      payload
    );
    if (state.current?.payload === payload) {
      renderChatPayload(payload, true);
      setChatError(
        "Сообщение не сохранено. Нажмите «Повторить»."
      );
    }
    return;
  }

  optimistic.delivery = queuedDelivery(request);
  // Для текста outbox уже сохранён и восстановит сообщение после перезагрузки.
  // Запись всей истории до отправки только задерживает Firestore и может
  // позже перезаписать более свежий подтверждённый снимок. Вложения оставляем
  // на прежнем пути: их локальное превью должно пережить загрузку.
  if (request.attachment) {
    await cacheChat(request.orderId, payload);
  }
  if (state.current?.payload === payload) {
    renderChatPayload(payload, true);
  }

  void transmitOptimisticMessage(
    optimistic
  );
}

  async function sendCustomerChatRequest(request) {
    const orderId = normalizeOrderId(request.orderId);
    // Credential belongs to this order incarnation, not just its visible number.
    const activationKey = `${orderKey(orderId)}|${request.chatToken}`;
    const transmissionKey = `${activationKey}|${request.clientMessageId || request.requestId}`;
    const running = state.messageTransmissions.get(transmissionKey);
    if (running) return running;

    const transmission = (async () => {
      const activating = state.chatActivationRequests.get(activationKey);
      if (activating) await activating;
      const current = state.current && normalizeOrderId(state.current.order?.orderId) === orderId
        && state.current.access?.chatToken === request.chatToken ? state.current : null;
      const access = state.access.get(orderKey(orderId)) || current?.access;
      const sameAccess = access?.chatToken === request.chatToken;
      const active = sameAccess && (access.chatCreated === true
        || current?.payload?.summary?.isActive === true
        || state.summaries.get(orderId)?.isActive === true);
      const passive = sameAccess && !active && access.contactChannel === "max";

      if (passive) {
        // GS saves the first customer message and activates the chat atomically.
        // A technical MAX token cannot link the chat before that write succeeds.
        const activation = (async () => {
          const result = await apiPost(request, request.attachment ? 90000 : 30000);
          if (result.message?.sender === "client") {
            const latest = state.access.get(orderKey(orderId)) || current?.access;
            if (latest?.chatToken === request.chatToken) {
              const nextAccess = await putAccess(orderId, { chatCreated: true });
              if (state.current && normalizeOrderId(state.current.order?.orderId) === orderId
                && state.current.access?.chatToken === request.chatToken) {
                state.current.access = nextAccess;
              }
            }
          }
          return result;
        })();
        state.chatActivationRequests.set(activationKey, activation);
        try { return await activation; }
        finally { state.chatActivationRequests.delete(activationKey); }
      }

      const bridge = realtimeBridge();
      if (!request.attachment && bridge?.sendText) {
        try {
          return await bridge.sendText({
            apiUrl: chatApiUrl(), seasonId: state.config?.seasonId || "",
            orderId: request.orderId, chatToken: request.chatToken, sender: "client",
            text: request.text, messageId: request.clientMessageId || request.requestId,
            createdAt: request.createdAt,
          });
        } catch (realtimeError) {
          state.realtimeReady.delete(orderKey(orderId));
          if (state.current === current) startChatPolling();
          console.warn("Мгновенная отправка недоступна, использован серверный канал", realtimeError);
        }
      }
      return apiPost(request, request.attachment ? 90000 : 30000);
    })();
    state.messageTransmissions.set(transmissionKey, transmission);
    try { return await transmission; }
    finally { state.messageTransmissions.delete(transmissionKey); }
  }

  async function transmitOptimisticMessage(
  optimistic
) {
  const request =
    optimistic?.retryRequest;

  if (!request?.requestId) {
    return;
  }

  request.createdAt = request.createdAt || optimistic.createdAt;

  const orderId =
    normalizeOrderId(request.orderId);

  const blocksComposer = Boolean(request.attachment);
  if (blocksComposer) {
    state.sendingAttachments++;
    updateChatSendButton();
  }

  try {
    const result = await sendCustomerChatRequest(request);
    const relayAcknowledged = result.relayAcknowledged || null;

    let confirmedMessage =
      result.message;

    // Не теряем мгновенное локальное
    // превью фотографии.
    const localBase64 =
      optimistic.attachment
        ?.localBase64 ||
      request.attachment?.base64 ||
      "";

    if (
      localBase64 &&
      confirmedMessage?.attachment
    ) {
      confirmedMessage = {
        ...confirmedMessage,

        attachment: {
          ...confirmedMessage.attachment,
          localBase64,
        },
      };
    }

    // Локальная связь с requestId позволяет безопасно
    // закончить очистку outbox после перезапуска PWA.
    confirmedMessage = {
      ...confirmedMessage,
      // Гарантируем общий stable ID даже для старого Apps Script ответа.
      clientMessageId:
        confirmedMessage?.clientMessageId ||
        request.clientMessageId ||
        request.requestId,
      localRequestId: request.requestId,
      // Ответ sendText/chat_send подтверждает приём, но realtime/history может
      // ещё вернуть предыдущий снимок. Держим сообщение локально до первого
      // серверного эха, не показывая пользователю отдельный статус.
      awaitingServerEcho: true,
    };

    const currentIsSameChat =
      state.current &&
      normalizeOrderId(
        state.current.order?.orderId
      ) === orderId;

    let confirmedPersisted = false;

    if (currentIsSameChat) {
      const messages =
        state.current.payload.messages;

      const pendingIndex =
        messages.findIndex(
          (item) =>
            item.messageId ===
            optimistic.messageId
        );

      const confirmedIndex =
        messages.findIndex(
          (item) =>
            item.messageId ===
            confirmedMessage.messageId
        );

      if (pendingIndex !== -1) {
        // Если серверное сообщение уже
        // успело прийти через синхронизацию,
        // просто убираем pending.
        if (
          confirmedIndex !== -1 &&
          confirmedIndex !== pendingIndex
        ) {
          messages.splice(
            pendingIndex,
            1
          );
        } else {
          messages.splice(
            pendingIndex,
            1,
            confirmedMessage
          );
        }
      } else if (
        confirmedIndex === -1
      ) {
        messages.push(
          confirmedMessage
        );
      }

      confirmedPersisted = await cacheChat(
        orderId,
        state.current.payload
      );

      renderChatPayload(
        state.current.payload,
        true
      );

      setChatError("");
    } else {
      // Клиент уже закрыл чат,
      // но сервер успел принять сообщение.
      const cached =
        await readCachedChat(orderId);

      if (cached?.messages) {
        const pendingIndex =
          cached.messages.findIndex(
            (item) =>
              item.messageId ===
              optimistic.messageId
          );

        const confirmedIndex =
          cached.messages.findIndex(
            (item) =>
              item.messageId ===
              confirmedMessage.messageId
          );

        if (pendingIndex !== -1) {
          if (
            confirmedIndex !== -1 &&
            confirmedIndex !==
              pendingIndex
          ) {
            cached.messages.splice(
              pendingIndex,
              1
            );
          } else {
            cached.messages.splice(
              pendingIndex,
              1,
              confirmedMessage
            );
          }
        } else if (
          confirmedIndex === -1
        ) {
          cached.messages.push(
            confirmedMessage
          );
        }

        confirmedPersisted = await cacheChat(
          orderId,
          cached
        );
      }
    }

    state.draftAccessPrimed.delete(orderKey(orderId));
    if (!request.attachment && currentIsSameChat && state.current?.access?.chatToken) {
      void ensureRealtimeOrder(state.current.order, state.current.access).catch((error) => {
        console.warn("Realtime-подписка после первого сообщения отложена", error);
      });
    }

    // Удаляем outbox только после подтверждения сервера
    // и сохранения подтверждённого сообщения локально.
    if (confirmedPersisted && relayAcknowledged) {
      try {
        await relayAcknowledged;
      } catch (relayError) {
        confirmedPersisted = false;
        console.warn("Сообщение доставлено через Firebase; архив будет повторён из outbox", relayError);
      }
    }
    if (confirmedPersisted) {
      try {
        await removeOutboxRequest(
          orderId,
          request.requestId
        );
      } catch (error) {
        console.warn(
          "Не удалось очистить outbox",
          error
        );
      }
    }

    // Большой base64 больше
    // для повторной отправки не нужен.
    if (optimistic.retryRequest) {
      optimistic.retryRequest.attachment =
        null;
    }
  } catch (error) {
    // Outbox НЕ удаляем.
    // Если сервер всё-таки успел принять
    // сообщение, повторный requestId
    // безопасно вернёт duplicate.
    const currentIsSameChat =
      state.current &&
      normalizeOrderId(
        state.current.order?.orderId
      ) === orderId;

    if (currentIsSameChat) {
      // Realtime/history может успеть заменить массив сообщений, пока файл
      // загружается. Меняем состояние актуальной карточки, а не только старой
      // ссылки optimistic — иначе интерфейс навсегда показывал «Загружается…».
      const currentOptimistic = state.current.payload.messages.find(
        (item) =>
          item.messageId === optimistic.messageId ||
          item.localRequestId === request.requestId ||
          item.clientMessageId === request.requestId ||
          item.retryRequest?.requestId === request.requestId
      );

      const failedMessage = currentOptimistic || optimistic;
      failedMessage.delivery = "error";
      failedMessage.retryRequest = failedMessage.retryRequest || request;

      await cacheChat(
        orderId,
        state.current.payload
      );

      renderChatPayload(
        state.current.payload,
        true
      );

      setChatError(
        error.message ||
          "Сообщение не отправлено. Нажмите «Повторить»."
      );
    }
  } finally {
    if (blocksComposer) {
      state.sendingAttachments = Math.max(0, state.sendingAttachments - 1);
      updateChatSendButton();
    }
  }
}
  async function retryOptimisticMessage(
  message
) {
  if (
    !state.current?.access?.chatToken ||
    !message?.retryRequest
  ) {
    return;
  }

  message.retryRequest.chatToken =
    state.current.access.chatToken;

  try {
    await saveOutboxRequest(
      message.retryRequest,
      message.createdAt
    );
  } catch (error) {
    console.warn(
      "Не удалось обновить outbox",
      error
    );

    message.delivery = "error";
    await cacheChat(
      state.current.order.orderId,
      state.current.payload
    );
    renderChatPayload(
      state.current.payload,
      true
    );
    setChatError(
      "Сообщение не сохранено. Нажмите «Повторить»."
    );
    return;
  }

  message.delivery = queuedDelivery(
    message.retryRequest
  );
  await cacheChat(
    state.current.order.orderId,
    state.current.payload
  );

  renderChatPayload(
    state.current.payload,
    true
  );

  await transmitOptimisticMessage(
    message
  );
}

  function createInfoRestoreCard() {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "info-restore-card";
    const icon = document.createElement("span");
    icon.textContent = "↻";
    const copy = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = "Восстановить заказ";
    const subtitle = document.createElement("small");
    subtitle.textContent = "Если вы сменили телефон или удалили приложение";
    copy.append(title, subtitle);
    const action = document.createElement("b");
    action.textContent = "Открыть";
    button.append(icon, copy, action);
    button.addEventListener("click", () => {
      elements.restoreId.value = "";
      elements.restorePhone.value = "+7";
      setInlineError(elements.restoreError, "");
      showOverlay(elements.restoreModal);
      setTimeout(() => elements.restoreId.focus(), 100);
    });
    return button;
  }

  async function restoreOrder() {
    const orderId = normalizeOrderId(elements.restoreId.value);
    const phone = elements.restorePhone.value.trim();
    if (!orderId || !/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/.test(phone)) {
      setInlineError(elements.restoreError, "Введите номер заказа и полный телефон.");
      return;
    }
    elements.restoreSubmit.disabled = true;
    elements.restoreSubmit.textContent = "Проверяем…";
    setInlineError(elements.restoreError, "");
    try {
      const requestId = randomRequestId("restore");
      const result = await apiPost({
        action: "chat_recover",
        orderId,
        phone,
        requestId,
      }, 26000);
      const order = result.order;
      saveOrderSnapshot({
        orderId: order.orderId,
        title: `ЗАКАЗ ${order.orderId}`,
        mode: "normal",
        orderLabel: "",
        name: order.name,
        phone,
        pickup: order.pickup,
        createdAt: order.createdAt || new Date().toISOString(),
        dateLabel: order.createdAt ? new Date(order.createdAt).toLocaleDateString("ru-RU") : "",
        total: order.total,
        totalItems: order.itemCount,
        items: order.items,
        clientRequestId: `restored:${requestId}`,
        seasonId: result.seasonId,
        contactChannel: result.summary?.contactChannel || "",
      });
      if (result.chatCreated && result.chatToken) {
        await putAccess(order.orderId, { chatToken: result.chatToken, chatCreated: true });
      }
      if (result.summary) state.summaries.set(normalizeOrderId(order.orderId), result.summary);
      await refreshChatSummaries();
      hideOverlay(elements.restoreModal);
      showToast("Заказ восстановлен");
    } catch (error) {
      setInlineError(elements.restoreError, error.message || "Не удалось восстановить заказ.");
    } finally {
      elements.restoreSubmit.disabled = false;
      elements.restoreSubmit.textContent = "Восстановить";
    }
  }

  elements.closeShare?.addEventListener("click", () => hideOverlay(elements.shareModal));
  elements.shareModal?.addEventListener("click", (event) => {
    if (event.target === elements.shareModal) hideOverlay(elements.shareModal);
  });
  elements.chooseChat?.addEventListener("click", () => void chooseInternalChat());
  elements.chooseMax?.addEventListener("click", () => void chooseMax());
  elements.closeChat?.addEventListener("click", closeOrderChat);
  elements.maxBack?.addEventListener("click", closeOrderChat);
  elements.maxContinue?.addEventListener("click", () => {
    if (state.current) state.current.maxWarningDismissed = true;
    if (elements.maxWarning) elements.maxWarning.hidden = true;
    elements.chatInput?.focus();
  });
  elements.chatComposer?.addEventListener("submit", sendComposerMessage);
  const activateChatFromTouch = () => {
    activateChatPolling(
      Date.now() - state.chatActivityAt >= CHAT_POLL_FAST_WINDOW,
    );
  };
  elements.chatMessages?.addEventListener("pointerdown", activateChatFromTouch, { passive: true });
  elements.chatComposer?.addEventListener("pointerdown", activateChatFromTouch, { passive: true });
  elements.chatInput?.addEventListener("input", () => {
    activateChatPolling(false);
    elements.chatInput.style.height = "auto";
    elements.chatInput.style.height = `${Math.min(elements.chatInput.scrollHeight, 116)}px`;
  });
  elements.chatInput?.addEventListener("paste", pasteChatImage);
  elements.chatAttachButton?.addEventListener("click", openChatFilePicker);
  elements.chatFile?.addEventListener("change", () => {
    const file = elements.chatFile.files?.[0] || null;
    elements.chatFile.value = "";
    void selectChatFile(file);
  });
  elements.removeChatFile?.addEventListener("click", clearPendingFile);
  elements.closeRestore?.addEventListener("click", () => hideOverlay(elements.restoreModal));
  elements.restoreModal?.addEventListener("click", (event) => {
    if (event.target === elements.restoreModal) hideOverlay(elements.restoreModal);
  });
  elements.restorePhone?.addEventListener("input", () => {
    elements.restorePhone.value = formatPhoneInput(elements.restorePhone.value);
    setInlineError(elements.restoreError, "");
  });
  elements.restoreSubmit?.addEventListener("click", () => void restoreOrder());
  elements.closePush?.addEventListener("click", () => dismissChatPushPrompt(true));
  elements.laterPush?.addEventListener("click", () => dismissChatPushPrompt(true));
  elements.enablePush?.addEventListener("click", () => void enableChatPushNotifications());
  elements.pushModal?.addEventListener("click", (event) => {
    if (event.target === elements.pushModal) dismissChatPushPrompt(true);
  });
  navigator.serviceWorker?.addEventListener("message", (event) => {
    const payload = event.data || {};
    const orderId = normalizeOrderId(payload.orderId);

    // Эта команда приходит ТОЛЬКО после клика по системному Push.
    // Сам приход уведомления использует catalog-chat-message и не должен
    // самовольно уводить пользователя из текущего экрана.
    if (payload.type === "catalog-open-chat") {
      if (!orderId) return;

      if (!state.initialized) {
        // Инициализация ещё идёт: сохраняем намерение в URL без перезагрузки.
        // initializeOrderChatClient() подхватит его, как только config готов.
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.set("chat", orderId);
        window.history.replaceState({}, "", `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
        return;
      }

      if (findSavedOrder(orderId)) {
        void openOrderChat(orderId).catch((error) => {
          console.warn("Не удалось открыть чат после клика Push", error);
        });
      } else {
        // Редкая страховка: локальный список ещё не успел восстановиться.
        void refreshChatSummaries().then(() => {
          if (findSavedOrder(orderId)) return openOrderChat(orderId);
          return null;
        }).catch((error) => console.warn("Не удалось восстановить чат из Push", error));
      }
      return;
    }

    if (payload.type !== "catalog-chat-message") return;
    applyPushedOrderFacts(orderId,payload.order,payload.revision);
    if (state.current && normalizeOrderId(state.current.order?.orderId) === orderId) {
      if (payload.order) activateChatPolling(true);
      else refreshChatFromPush(orderId, String(payload.messageId || ""));
    } else {
      void refreshChatSummaries();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopChatPolling();
    else {
      void refreshChatSummariesForView();
      if (state.current && !elements.chatModal.hidden) {
        const key = orderKey(state.current.order.orderId);
        if (state.chatCatchupNeeded.has(key) && isChatRealtimeHealthy(state.current.order.orderId)) {
          void pollCurrentChat(true);
        } else activateChatPolling(true);
      }
    }
  });

  window.addEventListener("tomato-chat-realtime-health", (event) => {
    if (event.detail?.seasonId !== state.config?.seasonId || !findSavedOrder(event.detail?.orderId)) return;
    const orderId = normalizeOrderId(event.detail.orderId);
    const key = orderKey(orderId);
    if (!event.detail.healthy) state.chatCatchupNeeded.add(key);
    if (!state.current || orderId !== normalizeOrderId(state.current.order?.orderId)) return;
    if (!event.detail.healthy) {
      state.chatActivityAt = Date.now();
      startChatPolling();
    } else {
      if (!document.hidden && state.chatCatchupNeeded.has(key)) void pollCurrentChat(true);
      else startChatPolling();
    }
  });
  window.addEventListener("offline", () => {
    state.chatActivityAt = Date.now();
    if (state.current) state.chatCatchupNeeded.add(orderKey(state.current.order.orderId));
    stopChatPolling();
  });

  window.addEventListener("online", () => {
    if (document.hidden) return;
    void refreshChatSummaries();
    if (state.current && !elements.chatModal.hidden) activateChatPolling(true);
  });

  // Only unhealthy realtime needs periodic Sheets fallback. The interval
  // is a local scheduler tick, not an HTTP request; healthy/hidden tabs skip it.
  let ranStatusFallback = false;
  window.setInterval(() => {
    if (document.hidden || navigator.onLine === false || !state.initialized ||
        state.config?.seasonClosed || !savedOrders.length || state.summariesRefreshPromise) return;
    if (allOrderStatusesHealthy()) {
      if (ranStatusFallback) {
        ranStatusFallback = false;
        void refreshChatSummaries();
      }
      return;
    }
    if (Date.now() - state.lastStatusSummaryAt < ORDER_STATUS_GS_FALLBACK_INTERVAL) return;
    ranStatusFallback = true;
    void refreshChatSummaries();
  }, 5000);

  window.getOrderChatUnreadTotal_ = getOrderChatUnreadTotal;
  window.appendSavedOrderChatControls_ = appendSavedOrderChatControls;
  window.openOrderShareChooser_ = openOrderShareChooser;
  window.createInfoRestoreCard_ = createInfoRestoreCard;
  window.openOrderChat_ = openOrderChat;
  window.refreshChatSummaries_ = () => refreshChatSummaries();
  window.refreshChatSummariesForView_ = () => refreshChatSummariesForView();
  window.initializeSubmittedOrderStatus_ = initializeSubmittedOrderStatus;

  void initializeOrderChatClient();
})();
