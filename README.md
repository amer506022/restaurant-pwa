# 🍽️ Restaurant PWA - Customer Web App

## هيكل المجلدات

```
restaurant-pwa/
├── public/
│   ├── index.html          ✅ صفحة HTML الرئيسية
│   ├── manifest.json       ✅ إعدادات PWA
│   └── sw.js               ✅ Service Worker للـ offline
├── src/
│   ├── App.jsx             ✅ الـ Router والـ App الرئيسي
│   ├── index.js            ✅ نقطة الدخول
│   ├── styles/
│   │   └── global.css      ✅ CSS Variables + Themes
│   ├── pages/
│   │   ├── HomePage.jsx        ✅ الصفحة الرئيسية + Cover + Categories
│   │   ├── MenuPage.jsx        ✅ صفحة القائمة الكاملة
│   │   ├── CartPage.jsx        ✅ السلة + Coupon
│   │   ├── CheckoutPage.jsx    ✅ إتمام الطلب + OTP + عنوان
│   │   ├── AccountPage.jsx     ✅ حساب العميل + Theme + Language
│   │   ├── ProductDetailPage.jsx ✅ تفاصيل المنتج + Weight/Size/Addons
│   │   └── OrderConfirmedPage.jsx ✅ تأكيد الطلب
│   ├── components/
│   │   ├── common/
│   │   │   └── BottomNav.jsx   ✅ شريط التنقل السفلي
│   │   └── menu/
│   │       └── ProductCard.jsx ✅ كارت المنتج بجميع أنواعه
│   ├── store/
│   │   └── useStore.js     ✅ Zustand stores (Cart + Customer + App + Menu)
│   ├── services/
│   │   ├── firebase.js     ✅ Firebase initialization
│   │   └── firestoreService.js ✅ كل عمليات Firebase
│   └── i18n/
│       ├── i18n.js         ✅ إعداد i18next
│       └── translations.js ✅ ترجمات عربي + إنجليزي
├── .env.example            ✅ متغيرات البيئة (انسخها لـ .env)
└── package.json            ✅ Dependencies
```

---

## 🚀 خطوات التشغيل

### 1. إنشاء مشروع Firebase

1. روح على https://console.firebase.google.com
2. اضغط **"Add project"**
3. اسم المشروع: `my-restaurant-app`
4. فعّل **Google Analytics** (اختياري)
5. اضغط **Create project**

### 2. إعداد Firebase Services

في Firebase Console:

**Authentication:**
- اضغط **Authentication** → **Get started**
- فعّل **Email/Password** و **Anonymous**

**Firestore Database:**
- اضغط **Firestore Database** → **Create database**
- اختار **Start in test mode** (للتطوير)
- اختار أقرب region

**Storage:**
- اضغط **Storage** → **Get started**
- اختار **Start in test mode**

### 3. الحصول على Firebase Config

- اضغط على **Project Settings** ⚙️
- اسفل **"Your apps"** اضغط `</>` (Web)
- اسم التطبيق: `restaurant-pwa`
- اضغط **Register app**
- انسخ الـ config

### 4. إعداد ملف .env

```bash
cp .env.example .env
```

افتح `.env` وحط فيه القيم من Firebase:

```
REACT_APP_FIREBASE_API_KEY=AIzaSy...
REACT_APP_FIREBASE_AUTH_DOMAIN=my-restaurant.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=my-restaurant-12345
REACT_APP_FIREBASE_STORAGE_BUCKET=my-restaurant-12345.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=123456789
REACT_APP_FIREBASE_APP_ID=1:123456789:web:abc123
REACT_APP_FIREBASE_DATABASE_URL=https://my-restaurant-12345-default-rtdb.firebaseio.com
```

### 5. تثبيت وتشغيل

```bash
npm install
npm start
```

---

## 🔥 هيكل Firestore Database

```
restaurants/
  {restaurantId}/                    ← default ID: "default"
    name: "اسم المطعم"
    nameAr: "اسم المطعم"
    tagline: "وصف"
    taglineAr: "وصف عربي"
    status: "open"                   ← open | busy | closed | break
    logoImage: "url..."
    coverImage: "url..."
    defaultDeliveryTime: 45
    
    categories/
      {categoryId}/
        name: "Burgers"
        nameAr: "برجر"
        icon: "🍔"
        order: 1
    
    products/
      {productId}/
        name: "Signature Burger"
        nameAr: "برجر مميز"
        description: "..."
        descriptionAr: "..."
        price: 65
        priceType: "piece"           ← piece | weight_gram | weight_kg | size
        categoryId: "cat_id"
        categoryName: "Burgers"
        categoryNameAr: "برجر"
        available: true
        outOfStock: false
        image: "url..."
        order: 1
        
        # للمنتجات بالوزن:
        minWeight: 100               ← أقل وزن مسموح
        weightStep: 250              ← خطوة الوزن (250g, 500g...)
        
        # للمنتجات بالحجم:
        sizes: [
          { key: "S", label: "Small", price: 25 },
          { key: "M", label: "Medium", price: 35 },
          { key: "L", label: "Large", price: 45 }
        ]
        
        # الإضافات (لأي نوع):
        addons: [
          { id: "a1", name: "Extra Sauce", nameAr: "صوص إضافي", price: 5 },
          { id: "a2", name: "Cheese", nameAr: "جبنة", price: 8 }
        ]
    
    orders/
      {orderId}/
        orderNumber: "ABC123"
        customerName: "..."
        customerPhone: "+20..."
        customerWhatsapp: "+20..."
        items: [...]
        deliveryAddress: {...}
        paymentMethod: "cash"
        subtotal: 170
        deliveryFee: 15
        total: 185
        status: "new"                ← new | inPrep | done | trash
        estimatedDelivery: 45
        createdAt: timestamp
    
    settings/
      general/
        paymentCash: true
        paymentOnline: false
        maxOrdersPerHour: 5
        antiSpamEnabled: true
      
      delivery/
        cities:
          القاهرة:
            default: 15
            areas:
              المعادي: 20
              مدينة نصر: 15
              الزمالك: 25
          الجيزة:
            default: 20
            areas:
              الدقي: 20
              المهندسين: 18
    
    coupons/
      {couponId}/
        code: "SAVE20"
        type: "percent"              ← percent | fixed
        value: 20
        active: true
        usageLimit: 100
        usedCount: 0
        expiresAt: timestamp
    
    customers/
      {phone}/
        name: "..."
        phone: "+20..."
        whatsapp: "+20..."
        addresses: [...]

otps/
  {phone}/
    otp: "12345"
    createdAt: timestamp
    expiresAt: timestamp
    verified: false
```

---

## ⚠️ ملاحظات مهمة

### OTP / WhatsApp
الكود الحالي بيعمل **Demo OTP** (بيظهر في toast). 
في الـ Production لازم تربط **WhatsApp Business API**:
- Twilio WhatsApp
- 360dialog  
- Vonage

### تعديل restaurantId
في `useStore.js` الـ `restaurantId` default هو `'default'`.
لو عندك أكتر من مطعم، حدد الـ ID من الـ URL:

```javascript
// في App.jsx أضف:
useEffect(() => {
  const id = window.location.hostname.split('.')[0];
  setRestaurantId(id);
}, []);
```

### Firestore Rules (للـ Production)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /restaurants/{restaurantId}/{document=**} {
      allow read: if true;
      allow write: if request.auth != null;
    }
    match /otps/{phone} {
      allow read, write: if true;
    }
  }
}
```

---

## 🏗️ Build للـ Production

```bash
npm run build
```

### Deploy على Firebase Hosting:
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# اختار build كـ public directory
firebase deploy
```

---

## الأخطاء اللي تم إصلاحها ✅

1. **هيكل المجلدات** — كل الملفات في مكانها الصح
2. **getTotal() bug** — حساب الوزن والكمية اتصلح
3. **getPriceDisplay()** — عرض السعر صح لكل أنواع المنتجات
4. **weight unit display** — kg/g بيتعرض صح
5. **incrementCouponUsage** — بيتعمل call عند تأكيد الطلب
6. **discount في Checkout** — المجموع بيحسب الخصم صح
7. **appliedCoupon state** — موجود في CheckoutPage
8. **Import paths** — كل الـ imports بالمسار الصح
