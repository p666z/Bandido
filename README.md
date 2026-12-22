# BANDIDO — الموقع ولوحة EZRA

واجهة عربية RTL مبنية بـ React 19 وTypeScript وVite، وتُنشر حاليًا على GitHub Pages. التطبيق يستخدم Firebase Auth وCloud Firestore، بينما تمر صور المنشورات في التصميم الجديد عبر Cloudflare Worker إلى KV. المشروع محليًا في `/home/ubuntu/Bandido`.

## الفحص المحلي

```sh
npm ci
npm test
npm run build
```

اختبارات الوحدة الحالية: 14 اختبارًا. ينتج Vite الملفات داخل `dist/`. يستخدم التطبيق `HashRouter` لتوافق GitHub Pages ومسار الإدارة الوحيد هو `/#/EZRA` (صفحة `ezra.html` تحوّل إليه). يُنشر الموقع legacy من `main:/`، لذلك تُنسخ ملفات `dist/` إلى جذر النشر مع الإبقاء على ملفات المصدر. ظهور الواجهة لا يعني اكتمال تكاملها: تسجيل EZRA والتفاعلات والصور يتطلب نشر Worker وقواعد Firebase.

## EZRA وFirebase

اسم المدير ثابت `ezra` ولا يقبل الموقع دخولًا إداريًا عبر البريد/كلمة المرور. عند أول إرسال لكلمة مرور صحيحة الطول، ينشئ Worker سجل `settings/admin` مرة واحدة ويحفظ salt وPBKDF2-SHA256 hash فقط، ثم يصدر Firebase custom token بclaims محددة. لا يوجد حقل اسم مستخدم قابل للتعديل أو رمز إعداد إضافي. بعد إنشاء السجل، تعمل كلمة المرور الأولى وحدها؛ أي محاولة تسجيل متزامنة لا تستبدلها. مفتاح حساب الخدمة يبقى Worker secret ولا يوضع في Git أو الواجهة.

صور المنشورات تُرفع وتُحذف فقط عبر `/images` في Worker؛ تُحظر عمليات الكتابة على `/posts/**` في Firebase Storage. القراءة القديمة بقيت لتوافق ملفات سبق رفعها. الإعجابات والمشاهدات تمر عبر `/interactions/...` بعد التحقق من Firebase ID token، وتُقرأ العدادات العامة لحظيًا من `post_interactions/{postId}`. قواعد `firestore.rules` تمنع العميل من كتابة تلك العدادات أو مستندات التفاعل مباشرة.

راجع `firestore.rules` و`storage.rules` قبل نشرهما إلى مشروع `bandido-cfaea`. يتطلب ذلك Firebase CLI موثقًا أو نشر القواعد من Google Cloud Console. فعّل Anonymous Auth للزوار وCustom Auth عبر Firebase Identity Toolkit إذا لم يكونا مفعّلين. حساب الخدمة `bandido-worker@bandido-cfaea.iam.gserviceaccount.com` أُنشئ ومُنح دور `Cloud Datastore User`، وحُفظ مفتاحه كـWorker secret دون ترك ملف المفتاح في مجلد المشروع أو التنزيلات.

## Cloudflare Worker وKV

اسم Worker: `bandido-firebase-config`، وعنوانه المعروف `https://bandido-firebase-config.bandido-cfaea.workers.dev`. KV binding في `worker/wrangler.toml` يشير إلى namespace `bandido-post-images` الحالي. مصدر Worker والاختبارات في `worker/src/`.

تم التحقق من وجود `FIREBASE_SERVICE_ACCOUNT_JSON` كـWorker secret، ومن إعداد قيم Firebase العامة وKV binding. لا يحتاج الكود الحالي إلى `EZRA_BOOTSTRAP_SECRET`؛ قد تبقى قيمة قديمة في إعدادات Worker لكنها غير مستخدمة. لا تضع أي قيمة سرية في أوامر shell أو ملفات المشروع. بعد نشر Worker، يختار المالك كلمة المرور الرئيسية بنفسه عبر صفحة `/EZRA`؛ لا تنشئ `settings/admin` نيابةً عنه.

يوضع عنوان Worker في `.env.local` غير المتعقب للبناء المحلي:

```env
VITE_BANDIDO_WORKER_URL=https://bandido-firebase-config.bandido-cfaea.workers.dev
```

الإعداد العام المرسل عبر `/firebase-config` هو بيانات عميل Firebase وليس اعتماد إدارة. CORS وحده ليس تفويضًا؛ قواعد Firebase والتحقق من الرموز هما الحاجز الأمني. `/generate-image` يبقى غير متاح ما لم يُربط مزود صور.

## محتوى الحساب

الأرشيف جزئي: أمكن التحقق محليًا من 13 سجلًا من أصل 43 منشورًا معروضًا للحساب وقت الفحص. لا يعلن الموقع اكتمال الأرشيف ولا تُختلق سجلات أو صور. بيانات Firestore تُدمج حسب shortcode من دون تكرار.

## حالة التفعيل في هذا التسليم

اجتاز المصدر `npm test` (14 اختبارًا) و`npm run build` مع تضمين عنوان Worker في بناء الواجهة. تم إعداد Worker secrets وFirebase vars وKV binding. رُفعت ملفات الواجهة المبنية وصفحة EZRA إلى جذر GitHub Pages مع الإبقاء على ملفات المصدر. لكن كود Worker الجديد لم يُنشر؛ يستجيب العامل الحي حاليًا بإصدار أقدم. كما لم تُنشر قواعد Firestore/Storage، ولم تُجر اختبارات التكامل للصور أو EZRA أو التفاعلات. لذلك قد تظهر صفحة EZRA الجديدة على الموقع، لكن ميزاتها الخلفية الجديدة لا تُعد مفعّلة حتى استكمال نشر Worker والقواعد والتحقق. لم يُغيّر هذا العمل كلمة مرور Google أو يُنشئ كلمة مرور EZRA نيابةً عن المالك.
