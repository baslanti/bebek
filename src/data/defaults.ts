import type { BabyNote, BabySettings, ChecklistItem, ChecklistSection } from '../types/baby';

export const STORAGE_KEY = 'bebek_ihtiyac_listesi_v3';

// Validation bounds synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_BOUNDS = {
  MAX_ID_LEN: 128,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  MAX_BABY_NAME_LEN: 60,
  MAX_LMP_DATE_LEN: 10,
  LMP_DATE_REGEX: /^(|[0-9]{4}-[0-9]{2}-[0-9]{2})$/,
  MAX_SECTION_TITLE_LEN: 100,
  MAX_EMOJI_LEN: 16,
  MAX_ITEM_NAME_LEN: 200,
  MIN_QTY: 1,
  MAX_QTY: 999,
  MIN_PRICE: 0,
  MAX_PRICE: 10000000,
  MAX_NOTE_TITLE_LEN: 120,
  MAX_NOTE_CONTENT_LEN: 5000,
} as const;

export const EMOJI_OPTIONS = [
  '🍼',
  '🛁',
  '🤱',
  '🧷',
  '👕',
  '👶',
  '🛏️',
  '🧥',
  '🎒',
  '🧸',
  '🚗',
  '🏥',
  '💊',
  '🧼',
  '🎀',
  '⭐',
];

function makeItem(
  id: string,
  listId: string,
  name: string,
  qty: number,
  sortOrder: number
): ChecklistItem {
  return {
    id,
    listId,
    name,
    qty,
    bought: false,
    price: '',
    sortOrder,
  };
}

export function createDefaultLists(): ChecklistSection[] {
  const rawSections: Array<{
    id: string;
    title: string;
    emoji: string;
    items: Array<[string, string, number]>;
  }> = [
    {
      id: 'bebek-bakimi',
      title: 'Bebek Bakımı',
      emoji: '🛁',
      items: [
        ['bb-1', '2-3 Kapüşonlu havlu', 2],
        ['bb-2', '2-4 yıkama bezi', 3],
        ['bb-3', 'Banyo oyuncakları', 1],
        ['bb-4', 'Banyo termometresi', 1],
        ['bb-5', 'Bebek banyo jeli', 1],
        ['bb-6', 'Bebek banyo losyonu', 1],
        ['bb-7', 'Bebek banyo yağı', 1],
        ['bb-8', 'Bebek küveti ya da banyosu', 1],
        ['bb-9', 'Bebek çamaşır deterjanı', 1],
        ['bb-10', 'Bebek şampuanı', 1],
        ['bb-11', 'Güvenli tırnak çakısı', 1],
        ['bb-12', 'Nazal aspiratör', 1],
        ['bb-13', 'Pamuklu çubuk / pamuk topu', 1],
        ['bb-14', 'Tarak / yumuşak fırça', 1],
        ['bb-15', 'Yumuşak sünger', 1],
      ],
    },
    {
      id: 'biberonla-besleme',
      title: 'Biberonla Besleme',
      emoji: '🍼',
      items: [
        ['bib-1', '5 Önlük', 5],
        ['bib-2', '6-8 Biberon', 6],
        ['bib-3', '6-8 biberon emziği', 6],
        ['bib-4', 'Bebek için süt tozu', 1],
        ['bib-5', 'Biberon fırçası', 1],
        ['bib-6', 'Biberon ısıtıcı', 1],
        ['bib-7', 'Sterilizatör kiti', 1],
      ],
    },
    {
      id: 'emzirme',
      title: 'Emzirme',
      emoji: '🤱',
      items: [
        ['emz-1', '3 Emzirme sütyeni', 3],
        ['emz-2', '5 Önlük', 5],
        ['emz-3', '6-8 Biberon', 6],
        ['emz-4', '6-8 biberon emziği', 6],
        ['emz-5', 'Anne sütü saklama kapları', 1],
        ['emz-6', 'Bir kutu göğüs pedi', 1],
        ['emz-7', 'Bol bluzlar', 2],
        ['emz-8', 'Emzirme yastığı', 1],
        ['emz-9', 'Emzirme şalı', 1],
        ['emz-10', 'Göğüs pompası', 1],
        ['emz-11', 'Meme ucu kremi', 1],
      ],
    },
    {
      id: 'alt-degistirme',
      title: 'Alt Değiştirme',
      emoji: '🧷',
      items: [
        ['alt-1', 'Alt değiştirme minderi ve örtüsü', 1],
        ['alt-2', 'Bebe losyonu', 1],
        ['alt-3', 'Bebek bezleri', 1],
        ['alt-4', 'Bebekler için ıslak mendil', 1],
        ['alt-5', 'El bezi', 2],
        ['alt-6', 'Kapaklı çöp tenekesi ya da kova', 1],
        ['alt-7', 'Krem', 1],
        ['alt-8', 'Kullan-at çöp torbası', 1],
        ['alt-9', 'Pamuklu çubuk / pamuk topu', 1],
      ],
    },
    {
      id: 'giyim',
      title: 'Giyim',
      emoji: '👕',
      items: [
        ['giy-1', '1 Ceket', 1],
        ['giy-2', '1 Eşofman takımı', 1],
        ['giy-3', '1 Kazak', 1],
        ['giy-4', '1 Çift Eldiven', 1],
        ['giy-5', '1 Şal', 1],
        ['giy-6', '2 Bebek battaniyesi', 2],
        ['giy-7', '2 kep ya da bebek şapkası', 2],
        ['giy-8', '3 Çift Bebek Eldiveni', 3],
        ['giy-9', '5 Hırka', 5],
        ['giy-10', '5 Patikli Pantolon', 5],
        ['giy-11', '5 Tek Parça Tulum', 5],
        ['giy-12', '5 Tek Parça Tulum Pijama', 5],
        ['giy-13', '5 Çift Çorap', 5],
      ],
    },
    {
      id: 'tulum-zibin',
      title: 'Tulumlar & Zıbın (Mevsim Geçişi)',
      emoji: '👶',
      items: [
        ['tz-1', '0-1 ay: 3-4 adet, uzun kollu, pamuklu tulum', 3],
        ['tz-2', '0-1 ay: 3-4 adet alt üst takım (hastane çıkışı set)', 3],
        ['tz-3', '0-3 ay: 5-6 adet uzun kollu tulum (çok kalın olmayan)', 5],
        ['tz-4', '0-3 ay: 5-6 adet alt üst takım', 5],
        ['tz-5', '3-6 ay: 5-6 adet ince, kısa/yarım kollu tulum', 5],
        ['tz-6', 'Uzun kollu zıbın (body): 5-6 adet', 5],
        ['tz-7', 'Kısa kollu zıbın (body): 4-5 adet', 4],
        ['tz-8', 'Kolsuz zıbın (body): 5-6 adet', 5],
      ],
    },
    {
      id: 'uyku-battaniye',
      title: 'Uyku, Hastane Çıkışı & Battaniye',
      emoji: '🛏️',
      items: [
        ['ub-1', 'İlk 2-3 ay uyku kundağı/gurusu (1.0 TOG ya da TOGsız)', 1],
        ['ub-2', '2-3 ay sonrası 0.2 - 0.3 TOG uyku tulumu', 1],
        ['ub-3', 'Hastane çıkışı seti (1-2 takım)', 2],
        ['ub-4', '2 ince pamuklu battaniye', 2],
        ['ub-5', '1 orta kalın battaniye (serin günler için)', 1],
        ['ub-6', '2-3 müslin örtü (tek katlı, 4 katlı)', 3],
        ['ub-7', '1 kalın battaniye (sonraki kış dönemi için)', 1],
        ['ub-8', 'İlk ay için 2-3 ince şapka + 1 bere', 3],
      ],
    },
    {
      id: 'ekstra-parcalar',
      title: 'Ekstra Parçalar',
      emoji: '🧥',
      items: [
        ['eks-1', '4-5 çift çorap', 4],
        ['eks-2', '1-2 çift patik (+6 ay için)', 1],
        ['eks-3', '1-2 ince hırka ya da yelek', 2],
        ['eks-4', '4-5 adet önlük', 4],
      ],
    },
  ];

  return rawSections.map((sec, sIndex) => ({
    id: sec.id,
    title: sec.title,
    emoji: sec.emoji,
    sortOrder: sIndex,
    items: sec.items.map(([id, name, qty], iIndex) =>
      makeItem(id, sec.id, name, qty, iIndex)
    ),
  }));
}

export function createDefaultNotes(): BabyNote[] {
  return [
    {
      id: 'note-mevsim',
      title: 'Mayıs - Haziran Mevsim Geçişi Notları',
      content:
        '• Beden seçimi: Doğum kilosu düşükse 0-1 ay biraz daha fazla alınabilir. Ama ağırlıklı olarak 0-3 ay kıyafetler kullanılacak.\n' +
        '• İlkbahar döneminde çok kalın parçalar yerine ince katmanlar çok daha işlevsel olur.\n' +
        '• Mevsim geçişinde doğan bebekler için en önemlisi kat kat giydirmek. Zıbın + tulum + hırka şeklinde kombinleyebilirsiniz.\n' +
        '• Astronot mont alma.',
      updatedAt: new Date().toLocaleDateString('tr-TR'),
    },
  ];
}

export const DEFAULT_SETTINGS: BabySettings = {
  babyName: '',
  gender: 'unknown',
  lmpDate: '',
};
