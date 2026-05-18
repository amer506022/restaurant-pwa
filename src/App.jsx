import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAppStore } from './store/useStore';
import { getRestaurantSettings, getRestaurantInfo } from './services/firestoreService';
import './i18n/i18n';
import './styles/global.css';


import BottomNav from './components/common/BottomNav';
import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import CartPage from './pages/CartPage';
import AccountPage from './pages/AccountPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmedPage from './pages/OrderConfirmedPage';

function AppContent() {
  const location = useLocation();
  const { theme, language, restaurantId, setSettings, setRestaurant } = useAppStore();

  const hideNav = ['/checkout', '/order-confirmed', '/product'].some(p =>
    location.pathname.startsWith(p)
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      root.setAttribute('data-theme', theme);
    }
  }, [theme]);

  useEffect(() => {
    document.body.setAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', language);
  }, [language]);

  useEffect(() => {
  if (!restaurantId) return;
  const unsub1 = getRestaurantSettings(restaurantId, (s) => setSettings(s));
  const unsub2 = getRestaurantInfo(restaurantId, (r) => setRestaurant(r));
  return () => { unsub1(); unsub2(); };
 }, [restaurantId]);

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-confirmed/:id" element={<OrderConfirmedPage />} />
      </Routes>
      {!hideNav && <BottomNav />}
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            fontFamily: 'inherit',
            fontSize: 14,
            borderRadius: 14,
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            boxShadow: 'var(--shadow-md)',
            border: '1px solid var(--border-color)',
          },
          success: { iconTheme: { primary: '#2ECC71', secondary: '#fff' } },
          error: { iconTheme: { primary: '#EF4444', secondary: '#fff' } },
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}