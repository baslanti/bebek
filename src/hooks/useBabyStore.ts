import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_SETTINGS,
  STORAGE_KEY,
  VALIDATION_BOUNDS,
  createDefaultLists,
  createDefaultNotes,
} from '../data/defaults';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import type {
  BabyNote,
  BabySettings,
  ChecklistItem,
  ChecklistSection,
  GenderOption,
} from '../types/baby';
import { clampQty, parsePrice, sanitizeId } from '../utils/calculations';

interface LocalSnapshot {
  lists: ChecklistSection[];
  notes: BabyNote[];
  settings: BabySettings;
}

function loadLocalData(): LocalSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
      const lists: ChecklistSection[] =
        Array.isArray(parsed.lists) && parsed.lists.length > 0
          ? parsed.lists.map((sec, sIdx) => ({
              id: sanitizeId(sec.id || `list-${sIdx}`),
              title: String(sec.title || 'Bölüm').slice(0, VALIDATION_BOUNDS.MAX_SECTION_TITLE_LEN),
              emoji: String(sec.emoji || '🍼').slice(0, VALIDATION_BOUNDS.MAX_EMOJI_LEN),
              sortOrder: typeof sec.sortOrder === 'number' ? sec.sortOrder : sIdx,
              items: Array.isArray(sec.items)
                ? sec.items.map((item, iIdx) => ({
                    id: sanitizeId(item.id || `item-${sIdx}-${iIdx}`),
                    listId: sanitizeId(sec.id || `list-${sIdx}`),
                    name: String(item.name || '').slice(0, VALIDATION_BOUNDS.MAX_ITEM_NAME_LEN),
                    qty: clampQty(Number(item.qty) || 1),
                    bought: Boolean(item.bought),
                    price: item.price === undefined || item.price === null ? '' : String(item.price),
                    sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : iIdx,
                  }))
                : [],
            }))
          : createDefaultLists();

      const notes: BabyNote[] = Array.isArray(parsed.notes)
        ? parsed.notes.map((n, idx) => ({
            id: sanitizeId(n.id || `note-${idx}`),
            title: String(n.title || 'Başlıksız Not').slice(0, VALIDATION_BOUNDS.MAX_NOTE_TITLE_LEN),
            content: String(n.content || '').slice(0, VALIDATION_BOUNDS.MAX_NOTE_CONTENT_LEN),
            updatedAt: String(n.updatedAt || new Date().toLocaleDateString('tr-TR')),
          }))
        : createDefaultNotes();

      const settings: BabySettings = {
        babyName: String(parsed.settings?.babyName || '').slice(0, VALIDATION_BOUNDS.MAX_BABY_NAME_LEN),
        gender:
          parsed.settings?.gender === 'girl' || parsed.settings?.gender === 'boy'
            ? parsed.settings.gender
            : 'unknown',
        lmpDate:
          typeof parsed.settings?.lmpDate === 'string' &&
          VALIDATION_BOUNDS.LMP_DATE_REGEX.test(parsed.settings.lmpDate)
            ? parsed.settings.lmpDate
            : '',
      };

      return { lists, notes, settings };
    }
  } catch (err) {
    console.error('Yerel veriler okunamadı:', err);
  }

  return {
    lists: createDefaultLists(),
    notes: createDefaultNotes(),
    settings: { ...DEFAULT_SETTINGS },
  };
}

function saveLocalData(data: LocalSnapshot) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Yerel veriler kaydedilemedi:', err);
  }
}

function formatDocDate(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleDateString('tr-TR');
  }
  return new Date().toLocaleDateString('tr-TR');
}

export function useBabyStore(onToast: (msg: string) => void) {
  const initialLocal = useRef<LocalSnapshot | null>(null);
  if (initialLocal.current === null) {
    initialLocal.current = loadLocalData();
  }

  const [lists, setLists] = useState<ChecklistSection[]>(initialLocal.current.lists);
  const [notes, setNotes] = useState<BabyNote[]>(initialLocal.current.notes);
  const [settings, setSettings] = useState<BabySettings>(initialLocal.current.settings);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [needsInitialCloudImport, setNeedsInitialCloudImport] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  // Track raw Firestore sections & items separately before combining
  const cloudSectionsRef = useRef<Array<Omit<ChecklistSection, 'items'>>>([]);
  const cloudItemsRef = useRef<ChecklistItem[]>([]);
  const priceTimersRef = useRef<Record<string, number>>({});
  const pendingPriceDraftsRef = useRef<Record<string, string>>({});

  // Keep latest lists/notes/settings in refs for explicit cloud import
  const latestLocalRef = useRef<LocalSnapshot>({ lists, notes, settings });
  useEffect(() => {
    latestLocalRef.current = { lists, notes, settings };
    if (!user || !cloudReady) {
      saveLocalData({ lists, notes, settings });
    }
  }, [lists, notes, settings, user, cloudReady]);

  const rebuildCombinedLists = useCallback(() => {
    const itemsByList = new Map<string, ChecklistItem[]>();
    for (const item of cloudItemsRef.current) {
      const draftPrice = pendingPriceDraftsRef.current[item.id];
      const mergedItem =
        draftPrice !== undefined ? { ...item, price: draftPrice } : item;
      const bucket = itemsByList.get(mergedItem.listId) ?? [];
      bucket.push(mergedItem);
      itemsByList.set(mergedItem.listId, bucket);
    }

    const sortedSections = [...cloudSectionsRef.current]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((sec) => ({
        ...sec,
        items: (itemsByList.get(sec.id) ?? []).sort((a, b) => a.sortOrder - b.sortOrder),
      }));

    setLists(sortedSections);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setCloudReady(false);
        setNeedsInitialCloudImport(false);
        const local = loadLocalData();
        setLists(local.lists);
        setNotes(local.notes);
        setSettings(local.settings);
      }
    });
    return unsubscribe;
  }, []);

  // Profile check & live Firestore subscriptions when signed in
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;

    let cancelled = false;
    let unsubLists: (() => void) | null = null;
    let unsubItems: (() => void) | null = null;
    let unsubNotes: (() => void) | null = null;

    const attachCloudListeners = () => {
      const listsPath = `users/${uid}/lists`;
      const itemsPath = `users/${uid}/items`;
      const notesPath = `users/${uid}/notes`;

      const listsQuery = query(
        collection(db, 'users', uid, 'lists'),
        where('ownerId', '==', uid),
        limit(50)
      );
      const itemsQuery = query(
        collection(db, 'users', uid, 'items'),
        where('ownerId', '==', uid),
        limit(500)
      );
      const notesQuery = query(
        collection(db, 'users', uid, 'notes'),
        where('ownerId', '==', uid),
        limit(100)
      );

      unsubLists = onSnapshot(
        listsQuery,
        (snap) => {
          cloudSectionsRef.current = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: String(data.title ?? ''),
              emoji: String(data.emoji ?? '🍼'),
              sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
            };
          });
          rebuildCombinedLists();
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, listsPath);
        }
      );

      unsubItems = onSnapshot(
        itemsQuery,
        (snap) => {
          cloudItemsRef.current = snap.docs.map((d) => {
            const data = d.data();
            const rawPrice = typeof data.price === 'number' ? data.price : 0;
            return {
              id: d.id,
              listId: String(data.listId ?? ''),
              name: String(data.name ?? ''),
              qty: clampQty(Number(data.qty) || 1),
              bought: Boolean(data.bought),
              price: rawPrice > 0 ? String(rawPrice) : '',
              sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
            };
          });
          rebuildCombinedLists();
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, itemsPath);
        }
      );

      unsubNotes = onSnapshot(
        notesQuery,
        (snap) => {
          const loadedNotes: BabyNote[] = snap.docs
            .map((d) => {
              const data = d.data();
              return {
                id: d.id,
                title: String(data.title ?? ''),
                content: String(data.content ?? ''),
                updatedAt: formatDocDate(data.updatedAt),
                _sortTime: data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : 0,
              };
            })
            .sort((a, b) => b._sortTime - a._sortTime)
            .map(({ _sortTime: _, ...rest }) => rest);
          setNotes(loadedNotes);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, notesPath);
        }
      );
    };

    const bootstrapUserProfile = async () => {
      const profilePath = `users/${uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (cancelled) return;
        if (!snap.exists()) {
          setCloudReady(false);
          setNeedsInitialCloudImport(true);
        } else {
          const data = snap.data();
          setSettings({
            babyName: String(data.babyName ?? ''),
            gender:
              data.gender === 'girl' || data.gender === 'boy' ? data.gender : 'unknown',
            lmpDate: String(data.lmpDate ?? ''),
          });
          setNeedsInitialCloudImport(false);
          setCloudReady(true);
          attachCloudListeners();
        }
      } catch (err) {
        if (!cancelled) {
          handleFirestoreError(err, OperationType.GET, profilePath);
        }
      }
    };

    void bootstrapUserProfile();

    return () => {
      cancelled = true;
      if (unsubLists) unsubLists();
      if (unsubItems) unsubItems();
      if (unsubNotes) unsubNotes();
    };
  }, [authReady, uid, rebuildCombinedLists]);

  // Clear pending debounce timers on unmount
  useEffect(() => {
    const timers = priceTimersRef.current;
    return () => {
      Object.values(timers).forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      setIsSyncing(true);
      await signInWithPopup(auth, googleProvider);
      onToast('Google hesabıyla giriş yapıldı');
    } catch (err) {
      console.error('Giriş hatası:', err);
      onToast('Giriş iptal edildi veya tamamlanamadı');
    } finally {
      setIsSyncing(false);
    }
  }, [onToast]);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      onToast('Hesaptan çıkış yapıldı');
    } catch (err) {
      console.error('Çıkış hatası:', err);
    }
  }, [onToast]);

  // Explicit user action: import current local lists/notes/settings into Firestore once
  const syncLocalToCloud = useCallback(async () => {
    const currentUid = auth.currentUser?.uid;
    if (!currentUid) return;
    setIsSyncing(true);
    const snapshot = latestLocalRef.current;
    const basePath = `users/${currentUid}`;
    try {
      const batch = writeBatch(db);
      const userRef = doc(db, 'users', currentUid);
      batch.set(userRef, {
        ownerId: currentUid,
        babyName: snapshot.settings.babyName.trim().slice(0, VALIDATION_BOUNDS.MAX_BABY_NAME_LEN),
        gender: snapshot.settings.gender,
        lmpDate: VALIDATION_BOUNDS.LMP_DATE_REGEX.test(snapshot.settings.lmpDate)
          ? snapshot.settings.lmpDate
          : '',
        seeded: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      snapshot.lists.forEach((sec, sIndex) => {
        const safeListId = sanitizeId(sec.id);
        batch.set(doc(db, 'users', currentUid, 'lists', safeListId), {
          ownerId: currentUid,
          title: (sec.title.trim() || 'Bölüm').slice(0, VALIDATION_BOUNDS.MAX_SECTION_TITLE_LEN),
          emoji: (sec.emoji || '🍼').slice(0, VALIDATION_BOUNDS.MAX_EMOJI_LEN),
          sortOrder: sIndex,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        sec.items.forEach((item, iIndex) => {
          const safeItemId = sanitizeId(item.id);
          batch.set(doc(db, 'users', currentUid, 'items', safeItemId), {
            ownerId: currentUid,
            listId: safeListId,
            name: (item.name.trim() || 'Ürün').slice(0, VALIDATION_BOUNDS.MAX_ITEM_NAME_LEN),
            qty: clampQty(item.qty),
            bought: Boolean(item.bought),
            price: parsePrice(item.price),
            sortOrder: iIndex,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      });

      snapshot.notes.forEach((note) => {
        const safeNoteId = sanitizeId(note.id);
        batch.set(doc(db, 'users', currentUid, 'notes', safeNoteId), {
          ownerId: currentUid,
          title: (note.title.trim() || 'Başlıksız Not').slice(0, VALIDATION_BOUNDS.MAX_NOTE_TITLE_LEN),
          content: note.content.slice(0, VALIDATION_BOUNDS.MAX_NOTE_CONTENT_LEN),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
      setNeedsInitialCloudImport(false);
      setCloudReady(true);

      // Re-attach live listeners by reloading profile effect via small trigger
      // Directly attach listeners here so UI updates immediately without refresh
      onToast('Listeleriniz buluta aktarıldı');
      window.location.reload();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, basePath);
    } finally {
      setIsSyncing(false);
    }
  }, [onToast]);

  const isCloudActive = Boolean(uid && cloudReady);

  const toggleBought = useCallback(
    async (listId: string, itemId: string) => {
      let nextBought = false;
      setLists((prev) =>
        prev.map((sec) =>
          sec.id !== listId
            ? sec
            : {
                ...sec,
                items: sec.items.map((item) => {
                  if (item.id !== itemId) return item;
                  nextBought = !item.bought;
                  return { ...item, bought: nextBought };
                }),
              }
        )
      );

      if (isCloudActive && uid) {
        const itemPath = `users/${uid}/items/${itemId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'items', itemId), {
            bought: nextBought,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, itemPath);
        }
      }
    },
    [isCloudActive, uid]
  );

  const setQty = useCallback(
    async (listId: string, itemId: string, rawQty: number) => {
      const nextQty = clampQty(rawQty);
      setLists((prev) =>
        prev.map((sec) =>
          sec.id !== listId
            ? sec
            : {
                ...sec,
                items: sec.items.map((item) =>
                  item.id === itemId ? { ...item, qty: nextQty } : item
                ),
              }
        )
      );

      if (isCloudActive && uid) {
        const itemPath = `users/${uid}/items/${itemId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'items', itemId), {
            qty: nextQty,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, itemPath);
        }
      }
    },
    [isCloudActive, uid]
  );

  const changeQty = useCallback(
    (listId: string, itemId: string, delta: number) => {
      const section = latestLocalRef.current.lists.find((s) => s.id === listId);
      const item = section?.items.find((i) => i.id === itemId);
      if (!item) return;
      void setQty(listId, itemId, (item.qty || 1) + delta);
    },
    [setQty]
  );

  const persistPriceNow = useCallback(
    async (itemId: string, rawValue: string) => {
      if (priceTimersRef.current[itemId]) {
        window.clearTimeout(priceTimersRef.current[itemId]);
        delete priceTimersRef.current[itemId];
      }
      delete pendingPriceDraftsRef.current[itemId];

      if (!isCloudActive || !uid) return;
      const itemPath = `users/${uid}/items/${itemId}`;
      try {
        await updateDoc(doc(db, 'users', uid, 'items', itemId), {
          price: parsePrice(rawValue),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, itemPath);
      }
    },
    [isCloudActive, uid]
  );

  const updatePrice = useCallback(
    (listId: string, itemId: string, value: string) => {
      pendingPriceDraftsRef.current[itemId] = value;
      setLists((prev) =>
        prev.map((sec) =>
          sec.id !== listId
            ? sec
            : {
                ...sec,
                items: sec.items.map((item) =>
                  item.id === itemId ? { ...item, price: value } : item
                ),
              }
        )
      );

      if (isCloudActive && uid) {
        if (priceTimersRef.current[itemId]) {
          window.clearTimeout(priceTimersRef.current[itemId]);
        }
        priceTimersRef.current[itemId] = window.setTimeout(() => {
          void persistPriceNow(itemId, value);
        }, 1000);
      }
    },
    [isCloudActive, uid, persistPriceNow]
  );

  const addItem = useCallback(
    async (listId: string, rawName: string) => {
      const name = rawName.trim().slice(0, VALIDATION_BOUNDS.MAX_ITEM_NAME_LEN);
      if (!name) return;

      const newId = sanitizeId(`item-${Date.now()}`);
      const newItem: ChecklistItem = {
        id: newId,
        listId,
        name,
        qty: 1,
        bought: false,
        price: '',
        sortOrder: 0,
      };

      setLists((prev) =>
        prev.map((sec) =>
          sec.id !== listId
            ? sec
            : {
                ...sec,
                items: [newItem, ...sec.items],
              }
        )
      );

      if (isCloudActive && uid) {
        const itemPath = `users/${uid}/items/${newId}`;
        try {
          await setDoc(doc(db, 'users', uid, 'items', newId), {
            ownerId: uid,
            listId,
            name,
            qty: 1,
            bought: false,
            price: 0,
            sortOrder: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, itemPath);
        }
      }
      onToast('Ürün eklendi');
    },
    [isCloudActive, uid, onToast]
  );

  const deleteItem = useCallback(
    async (listId: string, itemId: string) => {
      setLists((prev) =>
        prev.map((sec) =>
          sec.id !== listId
            ? sec
            : {
                ...sec,
                items: sec.items.filter((i) => i.id !== itemId),
              }
        )
      );

      if (isCloudActive && uid) {
        const itemPath = `users/${uid}/items/${itemId}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'items', itemId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, itemPath);
        }
      }
      onToast('Ürün silindi');
    },
    [isCloudActive, uid, onToast]
  );

  const createList = useCallback(
    async (rawTitle: string, emoji: string): Promise<string | null> => {
      const title = rawTitle.trim().slice(0, VALIDATION_BOUNDS.MAX_SECTION_TITLE_LEN);
      if (!title) {
        onToast('Lütfen bölüm adı yazın');
        return null;
      }
      const safeEmoji = (emoji || '🎒').slice(0, VALIDATION_BOUNDS.MAX_EMOJI_LEN);
      const newId = sanitizeId(`list-${Date.now()}`);
      const sortOrder = latestLocalRef.current.lists.length;

      const newSection: ChecklistSection = {
        id: newId,
        title,
        emoji: safeEmoji,
        sortOrder,
        items: [],
      };

      setLists((prev) => [...prev, newSection]);

      if (isCloudActive && uid) {
        const listPath = `users/${uid}/lists/${newId}`;
        try {
          await setDoc(doc(db, 'users', uid, 'lists', newId), {
            ownerId: uid,
            title,
            emoji: safeEmoji,
            sortOrder,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, listPath);
        }
      }
      onToast('Yeni bölüm oluşturuldu');
      return newId;
    },
    [isCloudActive, uid, onToast]
  );

  const deleteList = useCallback(
    async (listId: string) => {
      const target = latestLocalRef.current.lists.find((s) => s.id === listId);
      setLists((prev) => prev.filter((sec) => sec.id !== listId));

      if (isCloudActive && uid) {
        const listPath = `users/${uid}/lists/${listId}`;
        try {
          const batch = writeBatch(db);
          batch.delete(doc(db, 'users', uid, 'lists', listId));
          if (target) {
            target.items.forEach((item) => {
              batch.delete(doc(db, 'users', uid, 'items', item.id));
            });
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, listPath);
        }
      }
      onToast('Bölüm silindi');
    },
    [isCloudActive, uid, onToast]
  );

  const saveNote = useCallback(
    async (editingId: string | null, rawTitle: string, rawContent: string): Promise<boolean> => {
      const titleClean = rawTitle.trim();
      const contentClean = rawContent.trim();
      if (!titleClean && !contentClean) {
        onToast('Lütfen başlık veya not yazın');
        return false;
      }

      const finalTitle = (titleClean || 'Başlıksız Not').slice(
        0,
        VALIDATION_BOUNDS.MAX_NOTE_TITLE_LEN
      );
      const finalContent = contentClean.slice(0, VALIDATION_BOUNDS.MAX_NOTE_CONTENT_LEN);
      const todayStr = new Date().toLocaleDateString('tr-TR');

      if (editingId) {
        setNotes((prev) =>
          prev.map((n) =>
            n.id === editingId
              ? { ...n, title: finalTitle, content: finalContent, updatedAt: todayStr }
              : n
          )
        );

        if (isCloudActive && uid) {
          const notePath = `users/${uid}/notes/${editingId}`;
          try {
            await updateDoc(doc(db, 'users', uid, 'notes', editingId), {
              title: finalTitle,
              content: finalContent,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, notePath);
          }
        }
        onToast('Not güncellendi');
      } else {
        const newId = sanitizeId(`note-${Date.now()}`);
        setNotes((prev) => [
          { id: newId, title: finalTitle, content: finalContent, updatedAt: todayStr },
          ...prev,
        ]);

        if (isCloudActive && uid) {
          const notePath = `users/${uid}/notes/${newId}`;
          try {
            await setDoc(doc(db, 'users', uid, 'notes', newId), {
              ownerId: uid,
              title: finalTitle,
              content: finalContent,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, notePath);
          }
        }
        onToast('Not eklendi');
      }
      return true;
    },
    [isCloudActive, uid, onToast]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));

      if (isCloudActive && uid) {
        const notePath = `users/${uid}/notes/${noteId}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'notes', noteId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, notePath);
        }
      }
      onToast('Not silindi');
    },
    [isCloudActive, uid, onToast]
  );

  const saveSettings = useCallback(
    async (next: { babyName: string; gender: GenderOption; lmpDate: string }) => {
      const cleanSettings: BabySettings = {
        babyName: next.babyName.trim().slice(0, VALIDATION_BOUNDS.MAX_BABY_NAME_LEN),
        gender: next.gender,
        lmpDate: VALIDATION_BOUNDS.LMP_DATE_REGEX.test(next.lmpDate) ? next.lmpDate : '',
      };
      setSettings(cleanSettings);

      if (isCloudActive && uid) {
        const profilePath = `users/${uid}`;
        try {
          await updateDoc(doc(db, 'users', uid), {
            babyName: cleanSettings.babyName,
            gender: cleanSettings.gender,
            lmpDate: cleanSettings.lmpDate,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, profilePath);
        }
      }
      onToast('Ayarlar kaydedildi');
    },
    [isCloudActive, uid, onToast]
  );

  const resetAll = useCallback(async () => {
    const freshLists = createDefaultLists();
    const freshNotes = createDefaultNotes();
    const freshSettings: BabySettings = { ...DEFAULT_SETTINGS };

    if (!isCloudActive || !uid) {
      localStorage.removeItem(STORAGE_KEY);
      setLists(freshLists);
      setNotes(freshNotes);
      setSettings(freshSettings);
      saveLocalData({ lists: freshLists, notes: freshNotes, settings: freshSettings });
      onToast('Tüm veriler sıfırlandı');
      return;
    }

    setIsSyncing(true);
    const basePath = `users/${uid}`;
    try {
      // 1. Delete existing cloud lists, items, and notes
      const delBatch = writeBatch(db);
      latestLocalRef.current.lists.forEach((sec) => {
        delBatch.delete(doc(db, 'users', uid, 'lists', sec.id));
        sec.items.forEach((item) => {
          delBatch.delete(doc(db, 'users', uid, 'items', item.id));
        });
      });
      latestLocalRef.current.notes.forEach((note) => {
        delBatch.delete(doc(db, 'users', uid, 'notes', note.id));
      });
      await delBatch.commit();

      // 2. Write defaults back in one batch
      const createBatch = writeBatch(db);
      createBatch.update(doc(db, 'users', uid), {
        babyName: freshSettings.babyName,
        gender: freshSettings.gender,
        lmpDate: freshSettings.lmpDate,
        seeded: true,
        updatedAt: serverTimestamp(),
      });

      freshLists.forEach((sec, sIdx) => {
        createBatch.set(doc(db, 'users', uid, 'lists', sec.id), {
          ownerId: uid,
          title: sec.title,
          emoji: sec.emoji,
          sortOrder: sIdx,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        sec.items.forEach((item, iIdx) => {
          createBatch.set(doc(db, 'users', uid, 'items', item.id), {
            ownerId: uid,
            listId: sec.id,
            name: item.name,
            qty: item.qty,
            bought: false,
            price: 0,
            sortOrder: iIdx,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      });

      freshNotes.forEach((note) => {
        createBatch.set(doc(db, 'users', uid, 'notes', note.id), {
          ownerId: uid,
          title: note.title,
          content: note.content,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await createBatch.commit();
      setSettings(freshSettings);
      onToast('Tüm veriler sıfırlandı');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, basePath);
    } finally {
      setIsSyncing(false);
    }
  }, [isCloudActive, uid, onToast]);

  return {
    lists,
    notes,
    settings,
    user,
    authReady,
    cloudReady,
    needsInitialCloudImport,
    isSyncing,
    signInWithGoogle,
    signOutUser,
    syncLocalToCloud,
    toggleBought,
    changeQty,
    setQty,
    updatePrice,
    persistPriceNow,
    addItem,
    deleteItem,
    createList,
    deleteList,
    saveNote,
    deleteNote,
    saveSettings,
    resetAll,
  };
}
