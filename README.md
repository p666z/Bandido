# BANDIDO — متجر العلامة وموقعها

متجر عربي RTL مبني بـ React وTypeScript وVite. يعمل GitHub Pages حاليًا من ملفات البناء في جذر فرع `main` لأن الإعداد يستخدم branch-root.

## تشغيل وفحص محلي

```sh
npm ci
npm test
npm run build
```

ينشئ Vite الناتج في `dist/`. لتحديث GitHub Pages بالطريقة الحالية، انسخ الناتج المبني فقط إلى جذر المستودع ثم ارفعه إلى `origin/main`:

```sh
rm -rf assets
cp -a dist/. .
git add -A
git commit -m "build: publish BANDIDO site"
git push origin main
```

لا تضف `node_modules/` أو ملفات `.env*` أو بيانات Service Account إلى Git؛ `.env.example` وحده مثال آمن. يستخدم التطبيق `HashRouter` للعمل عند استضافة GitHub Pages من `/Bandido/`.

## Firebase — مشروع `bandido-cfaea`

يستخدم التطبيق Firebase Authentication وCloud Firestore وFirebase Storage. إعداد Firebase للويب يصل إلى المتصفح وقت التشغيل من Cloudflare Worker بدل تخزينه في ملفات المصدر. تذكير: `apiKey` في إعداد Firebase للويب معرّف عميل عام وليس اعتمادًا إداريًا؛ قواعد Firebase هي حاجز التفويض الفعلي. لا تضع Service Account JSON أو مفاتيح إدارة في الواجهة أو المستودع.

1. فعّل Email/Password للمدير وAnonymous Authentication للزوار الذين يستخدمون الإعجاب.
2. أنشئ مستخدم المدير، ثم امنحه custom claim باسم `admin: true` من بيئة موثوقة باستخدام Firebase Admin SDK. لا تضف واجهة عامة لتعيين هذا الدور.
3. راجع القواعد، ثم من جذر المستودع نفّذ بعد تسجيل دخول Firebase CLI بحساب مالك المشروع:

   ```sh
   firebase deploy --only database,firestore:rules,firestore:indexes,storage --project bandido-cfaea
   ```

   يستخدم الموقع Firestore وStorage؛ `database.rules.json` لقواعد Realtime Database إذا قررت استخدامه أيضًا. لا تُنشر القواعد من دون مراجعتها في Console أو Emulator.
4. راجع قيود مفتاح Firebase في Google Cloud Console (HTTP referrers للموقع وواجهات APIs اللازمة). لا تعتمد على قيد referrer بدل قواعد Firebase.
5. رفع صور الإدارة يقبل JPEG/PNG/WebP/AVIF حتى 15MB. يلزم إعداد Storage وbucket متاحان على خطة Firebase؛ لم يُختبر الرفع الفعلي بعد.

ملفات القواعد هي `database.rules.json` و`firestore.rules` و`storage.rules`، وفهرس Firestore في `firestore.indexes.json`. قواعد likes تمنع الزوار من قراءة UID الآخرين، والإعجاب يتطلب Auth مجهولًا أو حسابًا مسجلًا. تهيئة Firebase Authentication غير مكتملة حاليًا؛ لذلك لا يُعدّ تسجيل الدخول أو الإعجاب جاهزًا بعد، ولا توجد عدادات مشاهدات/إعجابات عامة موثوقة.

## Cloudflare Worker

المصدر في `worker/`. Worker `bandido-firebase-config` منشور على `https://bandido-firebase-config.bandido-cfaea.workers.dev` ويرجع إعداد Firebase العام عبر `/firebase-config`. لإعادة نشر تحديثات المصدر بعد تسجيل الدخول إلى حساب Cloudflare:

```sh
npx wrangler deploy --config worker/wrangler.toml
npx wrangler secret put FIREBASE_API_KEY --config worker/wrangler.toml
npx wrangler secret put FIREBASE_AUTH_DOMAIN --config worker/wrangler.toml
npx wrangler secret put FIREBASE_PROJECT_ID --config worker/wrangler.toml
npx wrangler secret put FIREBASE_STORAGE_BUCKET --config worker/wrangler.toml
npx wrangler secret put FIREBASE_MESSAGING_SENDER_ID --config worker/wrangler.toml
npx wrangler secret put FIREBASE_APP_ID --config worker/wrangler.toml
```

أدخل القيم بموجه Wrangler، لا في الأمر ولا في ملف. `SITE_ORIGIN` في `worker/wrangler.toml` مضبوط إلى `https://p666z.github.io` لاستخدام CORS. بعد النشر، ضع عنوان Worker العام في ملف محلي غير متتبع `.env.local`:

```env
VITE_BANDIDO_WORKER_URL=https://<worker>.<account>.workers.dev
```

ثم ابنِ الموقع وانسخ `dist/.` إلى الجذر وادفع الناتج إلى `main`. كل قيمة يرسلها `/firebase-config` إلى المتصفح تصبح مرئية للزائر؛ هذا مقصود لإعداد Firebase العام وليس سرًا. قواعد Firestore/Storage هي التفويض. المسار `/generate-image` يتحقق من المدخلات ويعيد `503 image_provider_not_configured` إلى أن يُربط مزود صور مرخّص؛ لا ينتج صورًا وهمية.

يمكن فحص Worker بطلب `GET /health` و`GET /firebase-config` من أصل الموقع. تقييد CORS لا يعادل مصادقة ولا يحمي Firebase من عميل مباشر.

## محتوى Instagram

المصدر الرسمي هو `https://www.instagram.com/bandido_iraq2/`. أُدرجت محليًا 13 صورة منشور أصلية مع الأوصاف وروابط المنشورات الدائمة لتظهر حتى عند غياب Firebase/Worker، وتُدمج بيانات Firestore حسب shortcode دون تكرار. ظهر للحساب 43 منشورًا وقت الفحص، لكن الروابط العامة التي أمكن التحقق منها واستخراجها كانت 13 فقط؛ لذلك هذا استيراد جزئي لا أرشيف كامل. تظهر الخلاصة الكاملة المتاحة على الرئيسية، وحركة fisheye المتجاوبة على الرئيسية والصفحات الداخلية مستوحاة من منطق ومعايرة معرض Chat العام.

## لوحة الإدارة

المدخل المنفصل هو `/Bandido/ezra.html` ويحوّل إلى بوابة `/#/EZRA` (يوجد `/#/admin` للتوافق). يستخدم Firebase Auth وcustom claim، بينما Firestore وStorage Rules يفرضان دور المدير من جهة الخادم. الإصدار الحالي يدعم إنشاء وتحرير ونشر المنشورات، استيراد JSON، رفع صور إلى Storage، سلة واستعادة وحذفًا نهائيًا بعد تأكيد، تغيير الثيم العام وسجل نشاط مختصر. يلزم تفعيل Email/Password في Firebase، وإنشاء حساب المدير ومنحه claim `admin: true` من بيئة موثوقة قبل أن يعمل الدخول؛ لا توجد واجهة تسجيل أولي عامة ولا حفظ لكلمة المرور في الصفحة أو الكوكي.

## النشر والحماية

GitHub Pages يخدم الموقع عبر HTTPS. لم يتم إعداد Cloudflare WAF أو DNS أو rate limiting على `p666z.github.io`; هذه الخدمات تحتاج تفويض Cloudflare، وحماية Zone على نطاق GitHub Pages تتطلب عادةً نطاقًا مملوكًا ومضافًا إلى Cloudflare. ملف `robots.txt` في مستودع المشروع سيكون على مسار `/Bandido/robots.txt` وليس جذر النطاق، لذلك لا يغني عن إعداد robots على جذر نطاق مخصص.
