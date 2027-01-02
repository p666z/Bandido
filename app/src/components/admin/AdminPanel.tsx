import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { Link } from 'react-router-dom';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';
import { getIdToken, type User } from 'firebase/auth';
import {
  Activity as ActivityIcon,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileEdit,
  FileText,
  Images,
  Layers,
  LogOut,
  Palette,
  Pencil,
  RotateCcw,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { isInstagramPostUrl, isOfficialBandidoRecord, instagramPostId, usableMedia } from '../../lib/instagram-import';
import { ADMIN_TABS, formatDateTime, loadManagedGallery, logAdmin, logo } from '../../lib/utils';
import { ThemeControlCenter } from './ThemeControlCenter';
import type { GalleryImage } from '../ImageCarousel';
import type {
  Activity,
  AdminTabId,
  BloomDisplaySize,
  BloomPosition,
  ManagedGallery,
  ManagedGalleryData,
  ManagedGalleryKind,
  Post,
} from '../../types/models';

const TAB_ICONS: Record<AdminTabId, typeof Palette> = {
  themes: Palette,
  publishing: Send,
  galleries: Images,
  drafts: FileEdit,
  activity: ActivityIcon,
};

const NAV_GROUPS = [
  { id: 'brand', label: 'الهوية والمظهر' },
  { id: 'content', label: 'إدارة المحتوى' },
  { id: 'system', label: 'النظام والسجل' },
] as const;

export function AdminPanel({
  db,
  workerUrl,
  user,
  onSignOut,
}: {
  db: Firestore;
  workerUrl: string;
  user: User;
  onSignOut: () => Promise<void>;
}) {
  const [items, setItems] = useState<Post[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [mosaicSlots, setMosaicSlots] = useState<string[]>(['واكس', 'شامبو', 'عناية رجالية', 'غير مصنف']);
  const [mosaicImages, setMosaicImages] = useState<GalleryImage[][]>([[], [], [], []]);
  const [pendingMosaicImages, setPendingMosaicImages] = useState<GalleryImage[][]>([[], [], [], []]);
  const [managedGalleries, setManagedGalleries] = useState<ManagedGallery[]>([]);
  const [managedGalleryData, setManagedGalleryData] = useState<Record<string, ManagedGalleryData>>({});
  const [pendingManagedImages, setPendingManagedImages] = useState<
    Record<string, Record<string, GalleryImage[]>>
  >({});
  const [newGalleryTitle, setNewGalleryTitle] = useState('');
  const [newGalleryKind, setNewGalleryKind] = useState<ManagedGalleryKind>('carousel');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('غير مصنف');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [editing, setEditing] = useState<Post | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const createGalleryLock = useRef(false);
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTabId>('themes');

  const activateAdminTab = (id: AdminTabId) => {
    setActiveAdminTab(id);
    window.requestAnimationFrame(() =>
      document.getElementById(`admin-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    );
  };

  useEffect(() => {
    const stopPosts = onSnapshot(
      collection(db, 'posts'),
      (snapshot) => setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Post))),
      () => setMessage('قواعد Firestore منعت قراءة الإدارة.'),
    );
    const stopSettings = onSnapshot(doc(db, 'settings', 'public'), (snapshot) => {
      const settings = snapshot.data() || {};
      if (
        Array.isArray(settings.mosaicSlots) &&
        settings.mosaicSlots.length === 4 &&
        settings.mosaicSlots.every((item: unknown) => typeof item === 'string')
      ) {
        setMosaicSlots(settings.mosaicSlots as string[]);
      }
      const rawGalleries = Array.isArray(settings.galleries)
        ? settings.galleries.filter((item: unknown): item is ManagedGallery =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof (item as ManagedGallery).id === 'string' &&
                typeof (item as ManagedGallery).title === 'string' &&
                ((item as ManagedGallery).kind === 'mosaic' ||
                  (item as ManagedGallery).kind === 'carousel' ||
                  (item as ManagedGallery).kind === 'bloom'),
            ),
          )
        : [];
      const nextGalleries = [...new Map(rawGalleries.map((item) => [item.id, item])).values()];
      setManagedGalleries(nextGalleries);
      void Promise.all(
        nextGalleries.map(async (gallery) => [gallery.id, await loadManagedGallery(workerUrl, gallery)] as const),
      )
        .then((loaded) => setManagedGalleryData(Object.fromEntries(loaded)))
        .catch(() => setMessage('تعذر تحميل صور المعارض الجديدة من KV.'));
    });
    const stopActivity = onSnapshot(
      query(collection(db, 'admin_activity'), orderBy('createdAt', 'desc')),
      (snapshot) =>
        setActivity(snapshot.docs.slice(0, 8).map((item) => ({ id: item.id, ...item.data() } as Activity))),
    );
    void fetch(`${workerUrl}/gallery`, { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = (await response.json()) as { slots?: unknown };
        if (!Array.isArray(payload.slots) || payload.slots.length !== 4) return;
        setMosaicImages(payload.slots.map((slot) => (Array.isArray(slot) ? (slot as GalleryImage[]) : [])));
      })
      .catch(() => setMessage('تعذر تحميل صور مربعات المعرض من KV.'));
    return () => {
      stopPosts();
      stopSettings();
      stopActivity();
    };
  }, [db, workerUrl]);

  useEffect(() => {
    ADMIN_TABS.forEach((tab) => {
      const panel = document.getElementById(`admin-${tab.id}`);
      panel?.setAttribute('role', 'tabpanel');
      panel?.setAttribute('aria-labelledby', `admin-tab-${tab.id}`);
      panel?.setAttribute('tabindex', '0');
    });
  }, []);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      if (instagramUrl.trim() && !isInstagramPostUrl(instagramUrl.trim())) {
        throw new Error('يجب إدخال رابط منشور Instagram رسمي صحيح.');
      }
      const record = await addDoc(collection(db, 'posts'), {
        title: title.trim(),
        description: description.trim(),
        caption: caption.trim(),
        category: category.trim() || 'غير مصنف',
        instagramUrl: instagramUrl.trim(),
        status: 'draft',
        media: [],
        slug: title.trim().toLowerCase().replace(/\s+/g, '-'),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      await logAdmin(db, user.uid, 'create-draft', record.id);
      setTitle('');
      setDescription('');
      setCaption('');
      setInstagramUrl('');
      setMessage('حُفظ المنشور كمسودة.');
    } catch {
      setMessage('تعذر إنشاء المسودة؛ راجع صلاحيات Firestore.');
    } finally {
      setBusy(false);
    }
  };

  const importJson = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setMessage('');
    let imported = 0;
    let duplicate = 0;
    let invalid = 0;
    let missingMedia = 0;
    try {
      const records: unknown = JSON.parse(await file.text());
      if (!Array.isArray(records)) throw new Error('يجب أن يكون ملف JSON مصفوفة منشورات.');
      for (const raw of records) {
        if (!raw || typeof raw !== 'object') {
          invalid++;
          continue;
        }
        const item = raw as Record<string, unknown>;
        const url = String(item.instagramUrl || item.url || '');
        const id = instagramPostId(item.id || item.shortcode, url);
        if (!id || !isOfficialBandidoRecord(item, url)) {
          invalid++;
          continue;
        }
        const media = usableMedia(item.media || item.images);
        if (!media.length) missingMedia++;
        const postRef = doc(db, 'posts', id);
        if ((await getDoc(postRef)).exists()) {
          duplicate++;
          continue;
        }
        const originalCaption = String(item.caption || '');
        await setDoc(postRef, {
          title: String(item.title || originalCaption.slice(0, 90) || `منشور ${id}`).slice(0, 180),
          description: String(item.description || '').slice(0, 2000),
          caption: originalCaption.slice(0, 5000),
          category: String(item.category || 'يحتاج مراجعة').slice(0, 120),
          status: 'draft',
          instagramUrl: url,
          media,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        imported++;
      }
      await logAdmin(db, user.uid, 'instagram-import', undefined);
      setMessage(
        `تقرير الاستيراد — أضيف ${imported} كمسودة، مكرر ${duplicate}، غير صالح ${invalid}، بلا صور ${missingMedia}.`,
      );
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'تعذر قراءة الملف.');
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      if (editing.instagramUrl && !isInstagramPostUrl(editing.instagramUrl)) {
        throw new Error('يجب إدخال رابط منشور Instagram رسمي صحيح.');
      }
      await updateDoc(doc(db, 'posts', editing.id), {
        title: editing.title.trim(),
        description: editing.description || '',
        caption: editing.caption || '',
        category: editing.category || 'غير مصنف',
        instagramUrl: editing.instagramUrl || '',
        updatedAt: new Date().toISOString(),
      });
      await logAdmin(db, user.uid, 'edit-post', editing.id);
      setEditing(null);
      setMessage('تم حفظ التعديلات.');
    } catch {
      setMessage('تعذر حفظ التعديلات.');
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (post: Post, status: string) => {
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        status,
        updatedAt: new Date().toISOString(),
        ...(status === 'published' ? { publishedAt: new Date().toISOString(), deletedAt: deleteField() } : {}),
        ...(status === 'trash' ? { deletedAt: new Date().toISOString() } : {}),
        ...(post.status === 'trash' && status === 'draft' ? { deletedAt: deleteField() } : {}),
      });
      await logAdmin(
        db,
        user.uid,
        status === 'trash' ? 'move-to-trash' : status === 'published' ? 'publish-post' : 'restore-post',
        post.id,
      );
      setMessage(
        status === 'trash'
          ? 'نُقل المنشور إلى سلة المحذوفات.'
          : status === 'published'
            ? 'نُشر المنشور.'
            : 'استُعيد كمسودة.',
      );
    } catch {
      setMessage('تعذر تغيير حالة المنشور.');
    }
  };

  const uploadMedia = async (post: Post, files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const created: GalleryImage[] = [];
    try {
      for (const file of Array.from(files)) {
        if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 15 * 1024 * 1024) {
          throw new Error('الصيغ المدعومة JPEG/PNG/WebP/AVIF وبحجم أقصى 15MB لكل صورة.');
        }
        const token = await getIdToken(user);
        const response = await fetch(`${workerUrl}/images?postId=${encodeURIComponent(post.id)}`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'content-type': file.type },
          body: file,
        });
        const result = (await response.json()) as { key?: string; url?: string; error?: string };
        if (!response.ok || !result.key || !result.url) {
          throw new Error(result.error || 'تعذر رفع الصورة إلى KV.');
        }
        created.push({ url: result.url, alt: file.name, path: result.key });
      }
      await updateDoc(doc(db, 'posts', post.id), {
        media: arrayUnion(...created),
        updatedAt: new Date().toISOString(),
      });
      await logAdmin(db, user.uid, 'upload-media', post.id);
      setMessage(`تم رفع ${created.length} صورة.`);
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'تعذر الرفع إلى Cloudflare KV.');
    } finally {
      setBusy(false);
    }
  };

  const removeMedia = async (post: Post, image: GalleryImage) => {
    if (!window.confirm('إزالة هذه الصورة من المنشور؟')) return;
    try {
      if (image.path?.startsWith(`posts/${post.id}/`)) {
        const token = await getIdToken(user);
        const response = await fetch(`${workerUrl}/images?key=${encodeURIComponent(image.path)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('تعذر حذف الصورة من KV.');
      }
      await updateDoc(doc(db, 'posts', post.id), {
        media: arrayRemove(image),
        updatedAt: new Date().toISOString(),
      });
      await logAdmin(db, user.uid, 'remove-media', post.id);
      setMessage('أزيلت الصورة.');
    } catch {
      setMessage('تعذرت إزالة الصورة أو الملف.');
    }
  };

  const replaceMedia = async (post: Post, index: number, file?: File) => {
    if (!file || !post.media?.[index]) return;
    setBusy(true);
    try {
      if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 15 * 1024 * 1024) {
        throw new Error('الصيغ المدعومة JPEG/PNG/WebP/AVIF وبحجم أقصى 15MB لكل صورة.');
      }
      const token = await getIdToken(user);
      const response = await fetch(`${workerUrl}/images?postId=${encodeURIComponent(post.id)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'content-type': file.type },
        body: file,
      });
      const result = (await response.json()) as { key?: string; url?: string; error?: string };
      if (!response.ok || !result.key || !result.url) {
        throw new Error(result.error || 'تعذر رفع الصورة البديلة.');
      }
      const oldImage = post.media[index];
      const media = [...post.media];
      media[index] = { url: result.url, alt: file.name, path: result.key };
      await updateDoc(doc(db, 'posts', post.id), { media, updatedAt: new Date().toISOString() });
      if (oldImage.path?.startsWith(`posts/${post.id}/`)) {
        await fetch(`${workerUrl}/images?key=${encodeURIComponent(oldImage.path)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      await logAdmin(db, user.uid, 'replace-media', post.id);
      setMessage('تم استبدال الصورة مع الحفاظ على مكانها.');
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : 'تعذر استبدال الصورة.');
    } finally {
      setBusy(false);
    }
  };

  const reorderMedia = async (post: Post, index: number, direction: -1 | 1) => {
    if (!post.media?.length) return;
    const next = index + direction;
    if (next < 0 || next >= post.media.length) return;
    const media = [...post.media];
    [media[index], media[next]] = [media[next], media[index]];
    try {
      await updateDoc(doc(db, 'posts', post.id), { media, updatedAt: new Date().toISOString() });
      await logAdmin(db, user.uid, 'reorder-media', post.id);
      setMessage('تم تغيير ترتيب الصور.');
    } catch {
      setMessage('تعذر تغيير ترتيب الصور.');
    }
  };

  const permanentlyDelete = async (post: Post) => {
    if (!window.confirm(`حذف «${post.title}» نهائيًا؟ لا يمكن التراجع.`)) return;
    setBusy(true);
    try {
      for (const image of post.media || []) {
        if (image.path?.startsWith(`posts/${post.id}/`)) {
          const token = await getIdToken(user);
          const response = await fetch(`${workerUrl}/images?key=${encodeURIComponent(image.path)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!response.ok && response.status !== 404) throw new Error('تعذر حذف الصورة من KV.');
        }
      }
      await deleteDoc(doc(db, 'posts', post.id));
      await logAdmin(db, user.uid, 'permanent-delete', post.id);
      setMessage('حُذف المنشور ووسائطه نهائيًا.');
    } catch {
      setMessage('تعذر الحذف النهائي؛ تحقق من صلاحيات التخزين أو أعد المحاولة.');
    } finally {
      setBusy(false);
    }
  };

  const publishMosaicSlots = async (slots: string[]) => {
    const normalized = slots.map((value) => value.trim().slice(0, 80));
    setBusy(true);
    setMessage('');
    try {
      await setDoc(
        doc(db, 'settings', 'public'),
        { mosaicSlots: normalized, updatedAt: new Date().toISOString(), updatedBy: user.uid },
        { merge: true },
      );
      setMosaicSlots(normalized);
      const response = await fetch(`${workerUrl}/gallery`, { cache: 'no-store' });
      if (response.ok) {
        const payload = (await response.json()) as { slots?: unknown };
        if (Array.isArray(payload.slots) && payload.slots.length === 4) {
          setMosaicImages(payload.slots.map((slot) => (Array.isArray(slot) ? (slot as GalleryImage[]) : [])));
        }
      }
      await logAdmin(db, user.uid, 'mosaic-slots', undefined);
      setMessage('تم حفظ ونشر تقسيمات المعرض الرباعي للزوار.');
    } catch {
      setMessage('تعذر حفظ تقسيمات المعرض.');
    } finally {
      setBusy(false);
    }
  };

  const uploadGalleryImages = async (slot: number, files: FileList | null) => {
    if (!files?.length) return;
    const selectedFiles = Array.from(files);
    setBusy(true);
    setMessage('');
    const selected = selectedFiles.map((file, index) => ({
      path: `pending-${slot}-${Date.now()}-${index}`,
      url: URL.createObjectURL(file),
      alt: file.name,
    }));
    setPendingMosaicImages((old) => old.map((images, index) => (index === slot ? selected : images)));
    const created: GalleryImage[] = [];
    try {
      const token = await getIdToken(user);
      for (const file of selectedFiles) {
        if (!/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 15 * 1024 * 1024) {
          throw new Error('الصيغ المدعومة JPEG/PNG/WebP/AVIF وبحجم أقصى 15MB لكل صورة.');
        }
        const response = await fetch(`${workerUrl}/gallery?slot=${slot}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'content-type': file.type,
            'x-file-name': encodeURIComponent(file.name),
          },
          body: file,
        });
        const result = (await response.json()) as { path?: string; url?: string; alt?: string; error?: string };
        if (!response.ok || !result.path || !result.url) {
          throw new Error(result.error || 'تعذر رفع الصورة إلى KV.');
        }
        created.push({ path: result.path, url: result.url, alt: result.alt || file.name });
      }
      selected.forEach((image) => URL.revokeObjectURL(image.url));
      setPendingMosaicImages((old) => old.map((images, index) => (index === slot ? [] : images)));
      setMosaicImages((old) =>
        old.map((images, index) => (index === slot ? [...images, ...created] : images)),
      );
      await logAdmin(db, user.uid, 'upload-mosaic-media', `mosaic-${slot + 1}`);
      setMessage(`تم رفع ${created.length} صورة إلى المربع ${slot + 1}.`);
    } catch (caught) {
      if (created.length) {
        selected.slice(0, created.length).forEach((image) => URL.revokeObjectURL(image.url));
        setPendingMosaicImages((old) =>
          old.map((images, index) => (index === slot ? images.slice(created.length) : images)),
        );
        setMosaicImages((old) =>
          old.map((images, index) => (index === slot ? [...images, ...created] : images)),
        );
        await logAdmin(db, user.uid, 'upload-mosaic-media-partial', `mosaic-${slot + 1}`);
      }
      setMessage(
        `${created.length ? `تم رفع ${created.length} صورة، ` : ''}${caught instanceof Error ? caught.message : 'تعذر رفع صور المربع إلى KV.'} المعاينات المتبقية محلية، أعد المحاولة.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const removeGalleryImage = async (slot: number, image: GalleryImage) => {
    if (!image.path || !window.confirm('إزالة هذه الصورة من مربع المعرض؟')) return;
    setBusy(true);
    try {
      const token = await getIdToken(user);
      const response = await fetch(`${workerUrl}/gallery?key=${encodeURIComponent(image.path)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('تعذر حذف الصورة من KV.');
      setMosaicImages((old) =>
        old.map((images, index) => (index === slot ? images.filter((item) => item.path !== image.path) : images)),
      );
      await logAdmin(db, user.uid, 'remove-mosaic-media', `mosaic-${slot + 1}`);
      setMessage('أزيلت الصورة من KV.');
    } catch {
      setMessage('تعذرت إزالة صورة المربع.');
    } finally {
      setBusy(false);
    }
  };

  const createManagedGallery = async () => {
    if (createGalleryLock.current) return;
    createGalleryLock.current = true;
    const titleValue = newGalleryTitle.trim().slice(0, 100);
    if (!titleValue) {
      createGalleryLock.current = false;
      setMessage('اكتب اسم المعرض أولاً.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const entry: ManagedGallery = {
        id: `g-${Date.now()}-${crypto.randomUUID().slice(0, 12)}`,
        title: titleValue,
        kind: newGalleryKind,
        ...(newGalleryKind === 'mosaic'
          ? { slotTitles: ['القسم الأول', 'القسم الثاني', 'القسم الثالث', 'القسم الرابع'] }
          : {}),
        ...(newGalleryKind === 'bloom'
          ? {
              displaySize: 'medium',
              position: 'after-gallery',
              sections: ['واكس', 'شامبو', 'عطور', 'العناية', 'إكسسوارات'].map((cat, index) => ({
                id: `b${index + 1}`,
                title: cat,
                category: cat,
                on: true,
              })),
            }
          : {}),
        createdAt: new Date().toISOString(),
      };
      await setDoc(
        doc(db, 'settings', 'public'),
        { galleries: arrayUnion(entry), updatedAt: new Date().toISOString(), updatedBy: user.uid },
        { merge: true },
      );
      setManagedGalleries((old) => (old.some((item) => item.id === entry.id) ? old : [...old, entry]));
      setManagedGalleryData((old) => ({
        ...old,
        [entry.id]: { carousel: [], slots: Array.from({ length: entry.kind === 'bloom' ? 8 : 4 }, () => []) },
      }));
      setNewGalleryTitle('');
      await logAdmin(db, user.uid, 'create-gallery', entry.id);
      setMessage(`تم إنشاء «${titleValue}». ارفع الصور الآن وسيظهر بالتسلسل للزوار.`);
    } catch {
      setMessage('تعذر إنشاء المعرض؛ راجع قواعد Firestore.');
    } finally {
      setBusy(false);
      createGalleryLock.current = false;
    }
  };

  const updateManagedGallery = async (gallery: ManagedGallery, patch: Partial<ManagedGallery>) => {
    const next = { ...gallery, ...patch };
    setBusy(true);
    setMessage('');
    try {
      const galleries = managedGalleries.map((item) => (item.id === gallery.id ? next : item));
      await setDoc(
        doc(db, 'settings', 'public'),
        { galleries, updatedAt: new Date().toISOString(), updatedBy: user.uid },
        { merge: true },
      );
      setManagedGalleries(galleries);
      await logAdmin(db, user.uid, 'edit-gallery', gallery.id);
      setMessage(`تم حفظ إعدادات «${next.title}».`);
    } catch {
      setMessage('تعذر حفظ اسم المعرض أو أقسامه.');
    } finally {
      setBusy(false);
    }
  };

  const deleteManagedGallery = async (gallery: ManagedGallery) => {
    if (!window.confirm(`حذف معرض «${gallery.title}» بالكامل؟ سيتم حذف إعداداته وكل صوره من KV ولا يمكن التراجع.`))
      return;
    setBusy(true);
    setMessage('');
    try {
      const token = await getIdToken(user);
      const galleryData = managedGalleryData[gallery.id] || { carousel: [], slots: [] };
      const images =
        gallery.kind === 'carousel'
          ? galleryData.carousel.map((image) => ({ image, slot: null }))
          : galleryData.slots.flatMap((slotImages, slot) => slotImages.map((image) => ({ image, slot })));
      for (const { image, slot } of images) {
        if (!image.path || image.path.startsWith('https://')) continue;
        const response = await fetch(
          `${workerUrl}/galleries?id=${encodeURIComponent(gallery.id)}&kind=${gallery.kind}${slot === null ? '' : `&slot=${slot}`}&key=${encodeURIComponent(image.path)}`,
          { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
        );
        const result = (await response.json().catch(() => ({}))) as { error?: string };
        if (!response.ok) throw new Error(result.error || 'تعذر حذف صورة من KV.');
      }
      const galleries = managedGalleries.filter((item) => item.id !== gallery.id);
      await setDoc(
        doc(db, 'settings', 'public'),
        { galleries, updatedAt: new Date().toISOString(), updatedBy: user.uid },
        { merge: true },
      );
      setManagedGalleries(galleries);
      setManagedGalleryData((old) => {
        const next = { ...old };
        delete next[gallery.id];
        return next;
      });
      await logAdmin(db, user.uid, 'delete-gallery', gallery.id);
      setMessage(`تم حذف «${gallery.title}» بالكامل وحذف ${images.length} صورة من KV.`);
    } catch (caught) {
      setMessage(caught instanceof Error ? `تعذر حذف المعرض: ${caught.message}` : 'تعذر حذف المعرض بالكامل.');
    } finally {
      setBusy(false);
    }
  };

  const uploadManagedGalleryImages = async (
    gallery: ManagedGallery,
    slot: number | null,
    files: FileList | null,
  ) => {
    if (!files?.length) return;
    const selectedFiles = Array.from(files);
    const invalidFile = selectedFiles.find(
      (file) => !/^image\/(jpeg|png|webp|avif)$/.test(file.type) || file.size > 15 * 1024 * 1024,
    );
    if (invalidFile) {
      setMessage('الصيغ المدعومة JPEG/PNG/WebP/AVIF وبحجم أقصى 15MB لكل صورة.');
      return;
    }
    setBusy(true);
    setMessage('');
    const pendingKey = slot === null ? 'carousel' : `slot-${slot}`;
    const previews = selectedFiles.map((file, index) => ({
      path: `pending-${gallery.id}-${pendingKey}-${Date.now()}-${index}`,
      url: URL.createObjectURL(file),
      alt: file.name,
    }));
    setPendingManagedImages((old) => ({
      ...old,
      [gallery.id]: { ...(old[gallery.id] || {}), [pendingKey]: previews },
    }));
    const created: GalleryImage[] = [];
    const externalCreated: Array<GalleryImage & { slot?: number; storage: 'catbox' }> = [];
    const appendCreated = () =>
      setManagedGalleryData((old) => {
        const current = old[gallery.id] || {
          carousel: [],
          slots: Array.from({ length: gallery.kind === 'bloom' ? 8 : 4 }, () => []),
        };
        return {
          ...old,
          [gallery.id]:
            gallery.kind === 'carousel'
              ? { ...current, carousel: [...current.carousel, ...created] }
              : {
                  ...current,
                  slots: current.slots.map((images, index) =>
                    index === (slot ?? 0) ? [...images, ...created] : images,
                  ),
                },
        };
      });
    try {
      const token = await getIdToken(user);
      for (const file of selectedFiles) {
        const queryString = `id=${encodeURIComponent(gallery.id)}&kind=${gallery.kind}${gallery.kind === 'mosaic' || gallery.kind === 'bloom' ? `&slot=${slot ?? 0}` : ''}`;
        let response: Response | undefined;
        let lastError: unknown;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            response = await fetch(`${workerUrl}/galleries?${queryString}`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'content-type': file.type,
                'x-file-name': encodeURIComponent(file.name),
              },
              body: file,
            });
            break;
          } catch (caught) {
            lastError = caught;
            if (attempt < 2) await new Promise((resolve) => window.setTimeout(resolve, 700 * (attempt + 1)));
          }
        }
        if (!response) {
          throw new Error(
            lastError instanceof TypeError
              ? 'تعذر الاتصال بخدمة رفع الصور. تحقق من الاتصال ثم أعد المحاولة.'
              : 'تعذر الاتصال بخدمة رفع الصور.',
          );
        }
        const result = (await response.json().catch(() => ({}))) as {
          path?: string;
          url?: string;
          alt?: string;
          storage?: 'kv' | 'catbox';
          error?: string;
        };
        if (!response.ok || !result.path || !result.url) {
          throw new Error(result.error || `تعذر رفع الصورة إلى KV (HTTP ${response.status}).`);
        }
        created.push({ path: result.path, url: result.url, alt: result.alt || file.name });
        if (result.storage === 'catbox') {
          externalCreated.push({
            path: result.path,
            url: result.url,
            alt: result.alt || file.name,
            ...(slot === null ? {} : { slot }),
            storage: 'catbox',
          });
        }
      }
      if (created.length !== selectedFiles.length) throw new Error('اكتمل الطلب دون استلام نتيجة لكل الصور.');
      if (externalCreated.length) {
        const galleries = managedGalleries.map((item) =>
          item.id === gallery.id
            ? { ...item, externalMedia: [...(item.externalMedia || []), ...externalCreated] }
            : item,
        );
        await setDoc(
          doc(db, 'settings', 'public'),
          { galleries, updatedAt: new Date().toISOString(), updatedBy: user.uid },
          { merge: true },
        );
        setManagedGalleries(galleries);
      }
      appendCreated();
      previews.forEach((image) => URL.revokeObjectURL(image.url));
      setPendingManagedImages((old) => ({
        ...old,
        [gallery.id]: { ...(old[gallery.id] || {}), [pendingKey]: [] },
      }));
      let auditSaved = true;
      try {
        await logAdmin(db, user.uid, 'upload-gallery-media', gallery.id);
      } catch {
        auditSaved = false;
      }
      setMessage(
        `تم رفع ${created.length} صورة إلى «${gallery.title}» (${externalCreated.length ? `${externalCreated.length} عبر Catbox احتياط` : 'KV'}).${auditSaved ? '' : ' لكن تعذر تسجيل العملية في سجل الإدارة.'}`,
      );
    } catch (caught) {
      if (created.length) {
        appendCreated();
        try {
          await logAdmin(db, user.uid, 'upload-gallery-media-partial', gallery.id);
        } catch {
          /* keep the KV result visible even if audit logging fails */
        }
      }
      previews.forEach((image) => URL.revokeObjectURL(image.url));
      setPendingManagedImages((old) => ({
        ...old,
        [gallery.id]: { ...(old[gallery.id] || {}), [pendingKey]: [] },
      }));
      const detail = caught instanceof Error ? caught.message : 'تعذر رفع صور المعرض.';
      setMessage(
        `${created.length ? `تم رفع ${created.length} من ${selectedFiles.length} صور. ` : `لم تُرفع أي صورة (0 من ${selectedFiles.length}). `}${detail} أعد اختيار الصور التي لم تُرفع.`,
      );
    } finally {
      setBusy(false);
    }
  };

  const removeManagedGalleryImage = async (
    gallery: ManagedGallery,
    image: GalleryImage,
    slot: number | null,
  ) => {
    if (!image.path || !window.confirm('إزالة هذه الصورة من المعرض؟')) return;
    setBusy(true);
    try {
      if (!image.path.startsWith('https://')) {
        const token = await getIdToken(user);
        const response = await fetch(
          `${workerUrl}/galleries?id=${encodeURIComponent(gallery.id)}&kind=${gallery.kind}${gallery.kind === 'mosaic' || gallery.kind === 'bloom' ? `&slot=${slot ?? 0}` : ''}&key=${encodeURIComponent(image.path)}`,
          { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
        );
        if (!response.ok) throw new Error('تعذر حذف الصورة من KV.');
      }
      if (image.path.startsWith('https://')) {
        const galleries = managedGalleries.map((item) =>
          item.id === gallery.id
            ? { ...item, externalMedia: (item.externalMedia || []).filter((media) => media.url !== image.url) }
            : item,
        );
        await setDoc(
          doc(db, 'settings', 'public'),
          { galleries, updatedAt: new Date().toISOString(), updatedBy: user.uid },
          { merge: true },
        );
        setManagedGalleries(galleries);
      }
      setManagedGalleryData((old) => {
        const current = old[gallery.id] || {
          carousel: [],
          slots: Array.from({ length: gallery.kind === 'bloom' ? 8 : 4 }, () => []),
        };
        return {
          ...old,
          [gallery.id]:
            gallery.kind === 'carousel'
              ? { ...current, carousel: current.carousel.filter((item) => item.path !== image.path) }
              : {
                  ...current,
                  slots: current.slots.map((images, index) =>
                    index === (slot ?? 0) ? images.filter((item) => item.path !== image.path) : images,
                  ),
                },
        };
      });
      await logAdmin(db, user.uid, 'remove-gallery-media', gallery.id);
      setMessage('أزيلت الصورة من المعرض ومن KV.');
    } catch {
      setMessage('تعذرت إزالة صورة المعرض.');
    } finally {
      setBusy(false);
    }
  };

  const publishedItems = items.filter((item) => item.status === 'published');
  const draftItems = items.filter((item) => item.status === 'draft');
  const trash = items.filter((item) => item.status === 'trash');

  const tabCount = (id: AdminTabId): number | null => {
    if (id === 'themes') return 18;
    if (id === 'publishing') return publishedItems.length;
    if (id === 'galleries') return managedGalleries.length;
    if (id === 'drafts') return draftItems.length + trash.length;
    if (id === 'activity') return activity.length;
    return null;
  };

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = (index + 1) % ADMIN_TABS.length;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp')
      next = (index - 1 + ADMIN_TABS.length) % ADMIN_TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = ADMIN_TABS.length - 1;
    else return;
    event.preventDefault();
    const nextId = ADMIN_TABS[next].id;
    activateAdminTab(nextId);
    window.requestAnimationFrame(() => document.getElementById(`admin-tab-${nextId}`)?.focus());
  };

  const renderEditForm = (post: Post) =>
    editing?.id === post.id ? (
      <form className="edit-form" onSubmit={saveEdit}>
        <div className="admin-form-grid">
          <label>
            العنوان
            <input
              value={editing.title}
              onChange={(event) => setEditing({ ...editing, title: event.target.value })}
              required
              maxLength={180}
            />
          </label>
          <label>
            التصنيف
            <input
              value={editing.category || ''}
              onChange={(event) => setEditing({ ...editing, category: event.target.value })}
            />
          </label>
        </div>
        <label>
          الوصف
          <textarea
            value={editing.description || ''}
            onChange={(event) => setEditing({ ...editing, description: event.target.value })}
          />
        </label>
        <label>
          النص الأصلي
          <textarea
            value={editing.caption || ''}
            onChange={(event) => setEditing({ ...editing, caption: event.target.value })}
          />
        </label>
        <label>
          رابط Instagram
          <input
            value={editing.instagramUrl || ''}
            onChange={(event) => setEditing({ ...editing, instagramUrl: event.target.value })}
          />
        </label>
        <div className="edit-form-actions">
          <button className="cta" disabled={busy}>
            <Check size={15} /> حفظ
          </button>
          <button type="button" className="secondary" onClick={() => setEditing(null)}>
            إلغاء
          </button>
        </div>
      </form>
    ) : null;

  const renderPostMediaRows = (post: Post) =>
    post.media?.map((image, index) => (
      <div className="media-row" key={`${image.url}-${index}`}>
        <img src={image.url} alt={image.alt} loading="lazy" />
        <span>{image.alt}</span>
        <button
          onClick={() => void reorderMedia(post, index, -1)}
          disabled={index === 0 || busy}
          aria-label="تحريك الصورة للأعلى"
        >
          <ChevronUp size={16} />
        </button>
        <button
          onClick={() => void reorderMedia(post, index, 1)}
          disabled={index === post.media!.length - 1 || busy}
          aria-label="تحريك الصورة للأسفل"
        >
          <ChevronDown size={16} />
        </button>
        <label className="file-button compact">
          استبدال
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            disabled={busy}
            onChange={(event) => {
              void replaceMedia(post, index, event.target.files?.[0]);
              event.currentTarget.value = '';
            }}
          />
        </label>
        <button onClick={() => void removeMedia(post, image)} aria-label="إزالة الصورة">
          إزالة
        </button>
      </div>
    ));

  return (
    <main className="page admin-panel" data-active-admin-tab={activeAdminTab}>
      <div className="admin-shell">
        {/* Desktop Grouped Sidebar */}
        <aside className="admin-sidebar" aria-label="التنقل الرئيسي للوحة الإدارة">
          <div className="admin-sidebar-brand">
            <img className="admin-sidebar-logo" src={logo} alt="BANDIDO" />
            <div>
              <strong>EZRA Studio</strong>
              <small>{user.email || 'ezra'}</small>
            </div>
          </div>

          <div className="admin-nav-groups" role="tablist" aria-label="أقسام لوحة الإدارة">
            {NAV_GROUPS.map((group) => (
              <div className="admin-nav-group" key={group.id}>
                <span className="admin-nav-group-label">{group.label}</span>
                <div className="admin-section-nav">
                  {ADMIN_TABS.filter((tab) => tab.group === group.id).map((tab) => {
                    const Icon = TAB_ICONS[tab.id];
                    const globalIndex = ADMIN_TABS.findIndex((item) => item.id === tab.id);
                    const count = tabCount(tab.id);
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        id={`admin-tab-${tab.id}`}
                        role="tab"
                        aria-controls={`admin-${tab.id}`}
                        aria-selected={activeAdminTab === tab.id}
                        tabIndex={activeAdminTab === tab.id ? 0 : -1}
                        onClick={() => activateAdminTab(tab.id)}
                        onKeyDown={(event) => handleTabKeyDown(event, globalIndex)}
                      >
                        <span className="admin-nav-btn-inner">
                          <Icon />
                          <span>{tab.label}</span>
                        </span>
                        {count !== null && <span className="admin-nav-count">{count}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="admin-sidebar-footer">
            <Link to="/" className="secondary">
              <ExternalLink size={15} /> عرض الموقع العام
            </Link>
            <button type="button" onClick={() => void onSignOut()} className="secondary">
              <LogOut size={15} /> خروج
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="admin-main">
          <div className="admin-head">
            <div>
              <span className="eyebrow">إدارة المحتوى والهوية</span>
              <h1>لوحة BANDIDO</h1>
              <small>{user.email}</small>
            </div>
            <div className="admin-head-actions">
              <Link to="/" className="secondary">
                <ExternalLink size={15} /> الموقع
              </Link>
              <button onClick={() => void onSignOut()} className="secondary">
                <LogOut size={15} /> خروج
              </button>
            </div>
          </div>

          {/* KPI Overview */}
          <section className="admin-overview" aria-label="ملخص المنشورات">
            <div className="admin-kpi-card">
              <div className="admin-kpi-meta">
                <b>{items.length}</b>
                <span>كل المنشورات</span>
              </div>
              <span className="admin-kpi-icon" aria-hidden="true">
                <Layers size={18} />
              </span>
            </div>
            <div className="admin-kpi-card is-published">
              <div className="admin-kpi-meta">
                <b>{publishedItems.length}</b>
                <span>منشور</span>
              </div>
              <span className="admin-kpi-icon" aria-hidden="true">
                <Send size={18} />
              </span>
            </div>
            <div className="admin-kpi-card is-draft">
              <div className="admin-kpi-meta">
                <b>{draftItems.length}</b>
                <span>مسودة</span>
              </div>
              <span className="admin-kpi-icon" aria-hidden="true">
                <FileText size={18} />
              </span>
            </div>
            <div className="admin-kpi-card is-trash">
              <div className="admin-kpi-meta">
                <b>{trash.length}</b>
                <span>في السلة</span>
              </div>
              <span className="admin-kpi-icon" aria-hidden="true">
                <Trash2 size={18} />
              </span>
            </div>
          </section>

          {/* Mobile Sticky Pill Tab Rail */}
          <nav className="admin-mobile-tabs" aria-label="أقسام الإدارة">
            {ADMIN_TABS.map((tab) => {
              const Icon = TAB_ICONS[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-selected={activeAdminTab === tab.id}
                  onClick={() => activateAdminTab(tab.id)}
                >
                  <Icon size={15} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {message && (
            <p role="status" aria-live="polite" className="admin-status-toast">
              {message}
            </p>
          )}

          {/* 01 — Themes & Identity */}
          <section id="admin-themes" className="admin-area">
            <div className="admin-area-heading">
              <span>01</span>
              <div>
                <h2>الثيمات والهوية</h2>
                <p>اختر الثيم العام من مكتبة واحدة؛ الثيم الأساسي وثيم المناسبة يُفعّلان بالطريقة نفسها.</p>
              </div>
            </div>
            <ThemeControlCenter db={db} user={user} />
          </section>

          {/* 02 — Publishing */}
          <section id="admin-publishing" className="admin-area">
            <div className="admin-area-heading">
              <span>02</span>
              <div>
                <h2>النشر</h2>
                <p>إدارة المنشورات الظاهرة للزوار.</p>
              </div>
            </div>
            <section className="admin-section">
              <h3>المنشورات المنشورة ({publishedItems.length})</h3>
              {publishedItems.length ? (
                publishedItems.map((post) => (
                  <article className="admin-row-wrap" key={post.id}>
                    <div className="admin-row">
                      <span>
                        {post.title} <small>منشور · {post.category || 'غير مصنف'}</small>
                      </span>
                      <button onClick={() => setEditing({ ...post })} aria-label="تعديل المنشور">
                        <Pencil size={15} />
                      </button>
                      <label className="file-button compact">
                        <Upload size={15} />
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          multiple
                          disabled={busy}
                          onChange={(event) => {
                            void uploadMedia(post, event.target.files);
                            event.currentTarget.value = '';
                          }}
                        />
                      </label>
                      <button onClick={() => void changeStatus(post, 'draft')}>إلغاء النشر</button>
                      <button onClick={() => void changeStatus(post, 'trash')} aria-label="نقل للسلة">
                        <Trash2 size={15} />
                      </button>
                    </div>
                    {renderPostMediaRows(post)}
                    {renderEditForm(post)}
                  </article>
                ))
              ) : (
                <p className="admin-empty">ماكو منشورات منشورة حاليًا.</p>
              )}
            </section>
          </section>

          {/* 03 — Galleries & Images */}
          <section id="admin-galleries" className="admin-area">
            <div className="admin-area-heading">
              <span>03</span>
              <div>
                <h2>المعارض والصور</h2>
                <p>إدارة صور المربعات والمعارض المتسلسلة في Cloudflare KV.</p>
              </div>
            </div>

            <section className="admin-section">
              <h3>تقسيمات المعرض الرباعي</h3>
              <p>
                كل مربع له تصنيف مستقل وصور خاصة به. الصور غير محدودة العدد وتُحفظ في Cloudflare KV، ولا
                تستبدل منشوراتك الحالية.
              </p>
              <div className="mosaic-settings">
                {mosaicSlots.map((slot, index) => (
                  <div className="mosaic-admin-slot" key={index}>
                    <label>
                      المربع {index + 1} · التصنيف
                      <input
                        value={slot}
                        onChange={(event) =>
                          setMosaicSlots((old) =>
                            old.map((value, item) => (item === index ? event.target.value : value)),
                          )
                        }
                        placeholder="مثال: شامبو"
                      />
                    </label>
                    <label className="file-button">
                      <Upload size={15} /> رفع صور للمربع {index + 1}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        multiple
                        disabled={busy}
                        onChange={(event) => {
                          void uploadGalleryImages(index, event.target.files);
                          event.currentTarget.value = '';
                        }}
                      />
                    </label>
                    <div className="mosaic-admin-images">
                      {mosaicImages[index]?.map((image) => (
                        <div key={image.path || image.url}>
                          <img src={image.url} alt={image.alt} />
                          <button
                            type="button"
                            onClick={() => void removeGalleryImage(index, image)}
                            disabled={busy}
                          >
                            إزالة
                          </button>
                        </div>
                      ))}
                      {pendingMosaicImages[index]?.length > 0 && (
                        <div className="mosaic-pending">
                          <small>معاينة مختارة (محلية)</small>
                          {pendingMosaicImages[index].map((image) => (
                            <div key={image.path}>
                              <img src={image.url} alt={image.alt} />
                              <small>{image.alt}</small>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="edit-form-actions">
                <button className="cta" disabled={busy} onClick={() => void publishMosaicSlots(mosaicSlots)}>
                  حفظ ونشر التصنيفات الأربعة
                </button>
              </div>
            </section>

            <section className="admin-section managed-gallery-admin">
              <h3>المعارض الجديدة المتسلسلة</h3>
              <p>
                أنشئ معرضاً متحركاً أو معرضاً رباعياً أو وردة Bloom جديدة. كل معرض له مساحة مستقلة في Cloudflare
                KV ولا يستبدل المعارض القديمة.
              </p>
              <div className="gallery-create-row">
                <input
                  value={newGalleryTitle}
                  onChange={(event) => setNewGalleryTitle(event.target.value)}
                  placeholder="اسم المعرض الجديد"
                  maxLength={100}
                />
                <select
                  value={newGalleryKind}
                  onChange={(event) => setNewGalleryKind(event.target.value as ManagedGalleryKind)}
                >
                  <option value="carousel">معرض متحرك</option>
                  <option value="mosaic">معرض رباعي</option>
                  <option value="bloom">Bloom Gallery · معرض الوردة</option>
                </select>
                <button className="cta" type="button" disabled={busy} onClick={() => void createManagedGallery()}>
                  إنشاء معرض
                </button>
              </div>

              {managedGalleries.map((gallery) => {
                const data = managedGalleryData[gallery.id] || { carousel: [], slots: [[], [], [], []] };
                return (
                  <article className="managed-gallery-admin-card" key={gallery.id}>
                    <div className="managed-gallery-admin-title">
                      <h3>
                        {gallery.title}{' '}
                        <small>
                          {gallery.kind === 'carousel'
                            ? 'متحرك'
                            : gallery.kind === 'bloom'
                              ? 'Bloom Gallery · وردة'
                              : 'رباعي'}
                        </small>
                      </h3>
                      <button
                        type="button"
                        className="danger-icon-button"
                        title="حذف المعرض بالكامل"
                        aria-label="حذف المعرض بالكامل"
                        disabled={busy}
                        onClick={() => void deleteManagedGallery(gallery)}
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    </div>

                    {gallery.kind === 'carousel' ? (
                      <>
                        <label className="file-button">
                          <Upload size={15} /> رفع صور للمعرض المتحرك
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            multiple
                            disabled={busy}
                            onChange={(event) => {
                              void uploadManagedGalleryImages(gallery, null, event.target.files);
                              event.currentTarget.value = '';
                            }}
                          />
                        </label>
                        <div className="mosaic-admin-images">
                          {data.carousel.map((image) => (
                            <div key={image.path || image.url}>
                              <img src={image.url} alt={image.alt} />
                              <button
                                type="button"
                                onClick={() => void removeManagedGalleryImage(gallery, image, null)}
                                disabled={busy}
                              >
                                إزالة
                              </button>
                            </div>
                          ))}
                          {(pendingManagedImages[gallery.id]?.carousel || []).length > 0 && (
                            <div className="mosaic-pending">
                              <small>صور مختارة — جارِ الرفع</small>
                              {(pendingManagedImages[gallery.id]?.carousel || []).map((image) => (
                                <div key={image.path}>
                                  <img src={image.url} alt={image.alt} />
                                  <small>{image.alt}</small>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    ) : gallery.kind === 'bloom' ? (
                      <div className="bloom-admin-settings">
                        <div className="bloom-admin-controls">
                          <label>
                            حجم الوردة
                            <select
                              value={gallery.displaySize || 'medium'}
                              onChange={(event) =>
                                void updateManagedGallery(gallery, {
                                  displaySize: event.target.value as BloomDisplaySize,
                                })
                              }
                            >
                              <option value="compact">صغير</option>
                              <option value="medium">متوسط</option>
                              <option value="large">كبير</option>
                            </select>
                          </label>
                          <label>
                            مكان الظهور
                            <select
                              value={gallery.position || 'after-gallery'}
                              onChange={(event) =>
                                void updateManagedGallery(gallery, {
                                  position: event.target.value as BloomPosition,
                                })
                              }
                            >
                              <option value="after-gallery">بعد المعارض</option>
                              <option value="before-posts">قبل المنشورات</option>
                            </select>
                          </label>
                        </div>
                        <div className="mosaic-settings">
                          {(gallery.sections || []).map((section, slot) => (
                            <div className="mosaic-admin-slot" key={section.id}>
                              <label>
                                بتلة {slot + 1} · اسم القسم
                                <input
                                  value={section.title}
                                  onChange={(event) =>
                                    setManagedGalleries((old) =>
                                      old.map((item) =>
                                        item.id === gallery.id
                                          ? {
                                              ...item,
                                              sections: (item.sections || []).map((value, index) =>
                                                index === slot
                                                  ? { ...value, title: event.target.value, category: event.target.value }
                                                  : value,
                                              ),
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                  onBlur={() =>
                                    void updateManagedGallery(gallery, { sections: gallery.sections })
                                  }
                                  maxLength={80}
                                />
                              </label>
                              <label className="file-button">
                                <Upload size={15} /> رفع صور للقسم
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp,image/avif"
                                  multiple
                                  disabled={busy}
                                  onChange={(event) => {
                                    void uploadManagedGalleryImages(gallery, slot, event.target.files);
                                    event.currentTarget.value = '';
                                  }}
                                />
                              </label>
                              <div className="mosaic-admin-images">
                                {(data.slots[slot] || []).map((image) => (
                                  <div key={image.path || image.url}>
                                    <img src={image.url} alt={image.alt} />
                                    <button
                                      type="button"
                                      onClick={() => void removeManagedGalleryImage(gallery, image, slot)}
                                      disabled={busy}
                                    >
                                      إزالة
                                    </button>
                                  </div>
                                ))}
                                {(pendingManagedImages[gallery.id]?.[`slot-${slot}`] || []).length > 0 && (
                                  <div className="mosaic-pending">
                                    <small>صور مختارة — جارِ الرفع</small>
                                    {(pendingManagedImages[gallery.id]?.[`slot-${slot}`] || []).map((image) => (
                                      <div key={image.path}>
                                        <img src={image.url} alt={image.alt} />
                                        <small>{image.alt}</small>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="mosaic-settings">
                        {data.slots.map((images, slot) => (
                          <div className="mosaic-admin-slot" key={slot}>
                            <label>
                              اسم القسم {slot + 1}
                              <input
                                value={
                                  (gallery.slotTitles || [
                                    'القسم الأول',
                                    'القسم الثاني',
                                    'القسم الثالث',
                                    'القسم الرابع',
                                  ])[slot] || ''
                                }
                                onChange={(event) =>
                                  setManagedGalleries((old) =>
                                    old.map((item) =>
                                      item.id === gallery.id
                                        ? {
                                            ...item,
                                            slotTitles: (
                                              item.slotTitles || [
                                                'القسم الأول',
                                                'القسم الثاني',
                                                'القسم الثالث',
                                                'القسم الرابع',
                                              ]
                                            ).map((value, index) =>
                                              index === slot ? event.target.value : value,
                                            ),
                                          }
                                        : item,
                                    ),
                                  )
                                }
                                onBlur={(event) => {
                                  const titles = [
                                    ...(gallery.slotTitles || [
                                      'القسم الأول',
                                      'القسم الثاني',
                                      'القسم الثالث',
                                      'القسم الرابع',
                                    ]),
                                  ];
                                  titles[slot] = event.currentTarget.value;
                                  void updateManagedGallery(gallery, { slotTitles: titles });
                                }}
                                maxLength={80}
                              />
                            </label>
                            <label className="file-button">
                              <Upload size={15} /> رفع صور
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/avif"
                                multiple
                                disabled={busy}
                                onChange={(event) => {
                                  void uploadManagedGalleryImages(gallery, slot, event.target.files);
                                  event.currentTarget.value = '';
                                }}
                              />
                            </label>
                            <div className="mosaic-admin-images">
                              {images.map((image) => (
                                <div key={image.path || image.url}>
                                  <img src={image.url} alt={image.alt} />
                                  <button
                                    type="button"
                                    onClick={() => void removeManagedGalleryImage(gallery, image, slot)}
                                    disabled={busy}
                                  >
                                    إزالة
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          </section>

          {/* 04 — Drafts, Import & Trash */}
          <section id="admin-drafts" className="admin-area">
            <div className="admin-area-heading">
              <span>04</span>
              <div>
                <h2>المسودات</h2>
                <p>إنشاء المسودات ومراجعتها واستيراد محتوى مصرح به.</p>
              </div>
            </div>

            <section className="admin-section">
              <h3>إنشاء مسودة جديدة</h3>
              <form className="admin-form" onSubmit={create}>
                <div className="admin-form-grid">
                  <label>
                    العنوان
                    <input
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      required
                      maxLength={180}
                    />
                  </label>
                  <label>
                    التصنيف
                    <input
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      maxLength={120}
                    />
                  </label>
                </div>
                <label>
                  الوصف
                  <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    maxLength={2000}
                  />
                </label>
                <div className="admin-form-grid">
                  <label>
                    النص الأصلي
                    <input
                      value={caption}
                      onChange={(event) => setCaption(event.target.value)}
                      maxLength={5000}
                    />
                  </label>
                  <label>
                    رابط Instagram
                    <input
                      type="url"
                      value={instagramUrl}
                      onChange={(event) => setInstagramUrl(event.target.value)}
                      placeholder="https://www.instagram.com/..."
                    />
                  </label>
                </div>
                <div>
                  <button className="cta" disabled={busy}>
                    حفظ كمسودة
                  </button>
                </div>
              </form>
            </section>

            <section className="admin-section">
              <h3>استيراد Instagram مصرح به</h3>
              <p>ارفع ملف JSON من تصدير تملكه أو بيانات مصرح بها. يمنع التكرار ويستورد العناصر كمسودات للمراجعة.</p>
              <div>
                <label className="file-button">
                  <Upload size={15} /> اختر ملف JSON
                  <input
                    type="file"
                    accept="application/json,.json"
                    disabled={busy}
                    onChange={(event) => {
                      void importJson(event.target.files?.[0]);
                      event.currentTarget.value = '';
                    }}
                  />
                </label>
              </div>
            </section>

            <section className="admin-section">
              <h3>قائمة المسودات ({draftItems.length})</h3>
              {draftItems.length ? (
                draftItems.map((post) => (
                  <article className="admin-row-wrap" key={post.id}>
                    <div className="admin-row">
                      <span>
                        {post.title} <small>مسودة · {post.category || 'غير مصنف'}</small>
                      </span>
                      <button onClick={() => setEditing({ ...post })} aria-label="تعديل المنشور">
                        <Pencil size={15} />
                      </button>
                      <label className="file-button compact">
                        <Upload size={15} />
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          multiple
                          disabled={busy}
                          onChange={(event) => {
                            void uploadMedia(post, event.target.files);
                            event.currentTarget.value = '';
                          }}
                        />
                      </label>
                      <button onClick={() => void changeStatus(post, 'published')}>نشر</button>
                      <button onClick={() => void changeStatus(post, 'trash')} aria-label="نقل للسلة">
                        <Trash2 size={15} />
                      </button>
                    </div>
                    {renderPostMediaRows(post)}
                    {renderEditForm(post)}
                  </article>
                ))
              ) : (
                <p className="admin-empty">ماكو مسودات حاليًا. استخدم نموذج «إنشاء مسودة جديدة» أعلاه.</p>
              )}
            </section>

            <section className="admin-section">
              <h3>سلة المحذوفات ({trash.length})</h3>
              {trash.length ? (
                trash.map((post) => (
                  <div className="admin-row-wrap" key={post.id}>
                    <div className="admin-row">
                      <span>{post.title}</span>
                      <button onClick={() => void changeStatus(post, 'draft')} aria-label="استعادة">
                        <RotateCcw size={15} />
                      </button>
                      <button disabled={busy} onClick={() => void permanentlyDelete(post)}>
                        حذف نهائي
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="admin-empty">السلة فارغة.</p>
              )}
            </section>
          </section>

          {/* 05 — Activity Log */}
          <section id="admin-activity" className="admin-area">
            <div className="admin-area-heading">
              <span>05</span>
              <div>
                <h2>سجل النشاط</h2>
                <p>آخر العمليات التي أجراها المدير.</p>
              </div>
            </div>
            <section className="admin-section">
              {activity.length ? (
                <div className="activity-list">
                  {activity.map((item) => (
                    <div className="activity-entry" key={item.id}>
                      <span className="activity-entry-action">
                        <i className="activity-entry-dot" aria-hidden="true" />
                        <span>{item.action}</span>
                        {item.postId && <small style={{ color: 'var(--muted)' }}>· {item.postId}</small>}
                      </span>
                      {item.createdAt && (
                        <span className="activity-entry-meta">{formatDateTime(item.createdAt)}</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="admin-empty">لا توجد أحداث مسجلة بعد.</p>
              )}
            </section>
          </section>
        </div>
      </div>
    </main>
  );
}
