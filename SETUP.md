# 🚀 خطوات تشغيل التطبيق كاملة

## الخطوة 1 — تثبيت الـ packages

```bash
npm install
```

---

## الخطوة 2 — إضافة بيانات أولية لـ Firestore

شغّل الـ seed مرة واحدة بس:

```bash
node seed-firebase.js
```

هيضيف تلقائياً:
- ✅ بيانات المطعم (الاسم، الحالة، وقت التوصيل)
- ✅ 5 أقسام (برجر، بيتزا، مشويات، مشروبات، حلويات)
- ✅ 6 منتجات بأنواع مختلفة (piece / size / weight_gram / weight_kg)
- ✅ أسعار التوصيل (القاهرة + الجيزة + الإسكندرية)
- ✅ إعدادات الدفع (كاش فقط افتراضياً)
- ✅ كوبون WELCOME20 (خصم 20%)

---

## الخطوة 3 — تشغيل التطبيق

```bash
npm start
```

التطبيق هيفتح على: http://localhost:3000

---

## الخطوة 4 — رفع Rules على Firestore

في Firebase Console:
- Firestore Database → Rules → الصق محتوى `firestore.rules` → Publish

---

## الخطوة 5 — Deploy على Firebase Hosting (اختياري)

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# public directory: build
# single page app: Yes
npm run build
firebase deploy
```

---

## تعديل بيانات المطعم

بعد ما التطبيق يشتغل، تقدر تعدل البيانات من:
**Firebase Console → Firestore Database → restaurants → default**

### تغيير حالة المطعم:
`status` → `open` أو `busy` أو `closed` أو `break`

### إضافة صورة للمطعم:
- ارفع الصورة على Firebase Storage
- انسخ الـ URL وحطه في `logoImage` أو `coverImage`

---

## الـ Restaurant ID

التطبيق بيستخدم `restaurantId = 'default'`
لو عايز تغير الاسم، عدّل في:
`src/store/useStore.js` → السطر: `restaurantId: 'default'`

---

## مشاكل شائعة

**مشكلة: "Firebase not initialized"**
→ تأكد إن ملف `.env` موجود وفيه البيانات الصح، وأعد تشغيل `npm start`

**مشكلة: "Permission denied"**
→ تأكد إن Firestore Rules على test mode أو ارفع ملف `firestore.rules`

**مشكلة: "Persistence failed"**
→ طبيعي لو عندك أكتر من tab مفتوح، مش هيأثر على التطبيق
