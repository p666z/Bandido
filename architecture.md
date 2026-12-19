# معمارية متجر BANDIDO — تحديث Instagram

المتجر واجهة React 19 وTypeScript مبنية بواسطة Vite من `app/` مع `base: /Bandido/`. GitHub Pages يخدم ناتج البناء المنسوخ إلى جذر المستودع. أصول المصدر العامة تحت `app/public/`، وتُنسخ إلى `dist/` ثم إلى الجذر عند الإصدار.

تسلسل بيانات المنشورات: `app/src/data/instagram-posts.ts` هو fallback ثابت لسجلات الحساب العام التي أمكن التحقق منها، وصورها محفوظة في `app/public/images/instagram/`. تُدمج سجلات Firestore المنشورة مع fallback باستخدام shortcode كمفتاح؛ بيانات Firestore لها الأولوية، لكن صور fallback تبقى إذا لم يتضمن السجل السحابي وسائط. الصور المستوردة لا تعتمد على روابط CDN موقعة أو مؤقتة.

مكون `ImageCarousel` يعرض معرضًا دائريًا ذا منظور 3D وحركة fisheye مستوحاة من حركة الصور فقط في موقع Chat؛ لا ينقل وظائف أو عناصر واجهة Chat/NAZ. الروابط والصور الفردية قابلة للفتح بالنقر، بينما السحب يغيّر الشريحة. `app/src/styles.css` يوفر قواعد الحركة المتجاوبة واحترام `prefers-reduced-motion`.

شعار المستخدم يُستخدم من `app/public/brand/` في الواجهة ومن `app/public/icons/` كأيقونات PWA. كل المنشورات المستوردة حتى الآن 13 من أصل 43 ظاهرة للحساب؛ الواجهة والاختبارات لا تدّعي اكتمال الأرشيف.

التحقق والنشر: `npm test` ثم `npm run build`؛ نسخ `dist/.` إلى جذر المستودع وفق تعليمات `README.md`، ثم commit/push إلى `origin/main` لتحديث GitHub Pages.
