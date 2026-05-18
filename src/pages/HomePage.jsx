// src/pages/HomePage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore, useMenuStore } from '../store/useStore';
import { getRestaurantInfo, getCategories, getProducts } from '../services/firestoreService';
import ProductCard from '../components/menu/ProductCard';

export default function HomePage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { restaurantId, setRestaurant } = useAppStore();
  const { categories, products, setCategories, setProducts, activeCategoryId, setActiveCategory, searchQuery, setSearchQuery } = useMenuStore();
  const [restaurant, setRestaurantLocal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showUnavailableModal, setShowUnavailableModal] = useState(false);
  const [coverLoaded, setCoverLoaded] = useState(false);
  const isRTL = i18n.language === 'ar';
  const searchRef = useRef();

  useEffect(() => {
    const unsub1 = getRestaurantInfo(restaurantId, (data) => {
      setRestaurantLocal(data);
      setRestaurant(data);
      setLoading(false);
      if (data && data.status !== 'open') {
        setShowUnavailableModal(true);
      }
    });
    const unsub2 = getCategories(restaurantId, (cats) => {
      setCategories(cats);
      if (cats.length > 0 && !activeCategoryId) {
        setActiveCategory(cats[0].id);
      }
    });
    const unsub3 = getProducts(restaurantId, setProducts);
    return () => { unsub1(); unsub2(); unsub3(); };
  }, [restaurantId]);

  const filteredProducts = products.filter(p => {
    const matchCategory = !activeCategoryId || p.categoryId === activeCategoryId;
    const matchSearch = !searchQuery || 
      p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.nameAr?.includes(searchQuery);
    return matchCategory && matchSearch;
  });

  const getStatusInfo = (status) => {
    const map = {
      open: { label: t('open'), cls: 'status-open', dot: true },
      busy: { label: t('busy'), cls: 'status-busy', dot: true },
      closed: { label: t('closed'), cls: 'status-closed', dot: false },
      break: { label: t('break'), cls: 'status-break', dot: false },
    };
    return map[status] || map.closed;
  };

  const statusInfo = getStatusInfo(restaurant?.status);

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="page-container" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* ── COVER HERO ─────────────────────────────────────── */}
      <div style={{ position: 'relative', height: 260, overflow: 'hidden' }}>
        {restaurant?.coverImage ? (
          <img
            src={restaurant.coverImage}
            alt="cover"
            style={{
              width: '100%', height: '100%', objectFit: 'cover',
              opacity: coverLoaded ? 1 : 0, transition: 'opacity 0.5s ease'
            }}
            onLoad={() => setCoverLoaded(true)}
          />
        ) : (
          <div style={{
            width: '100%', height: '100%',
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
          }} />
        )}

        {/* Gradient Overlay */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.6) 100%)',
        }} />

        {/* Restaurant Info Overlay */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            position: 'absolute', bottom: 20, left: 16, right: 16,
          }}
        >
          <div className="glass" style={{
            borderRadius: 20, padding: '16px 20px',
            display: 'flex', alignItems: 'center', gap: 14,
          }}>
            {/* Logo */}
            <div style={{
              width: 56, height: 56, borderRadius: 16,
              background: restaurant?.logoImage ? 'transparent' : 'rgba(255,255,255,0.2)',
              overflow: 'hidden', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {restaurant?.logoImage ? (
                <img src={restaurant.logoImage} alt="logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: 28 }}>🍽️</span>
              )}
            </div>

            {/* Name & Status */}
            <div style={{ flex: 1 }}>
              <h1 style={{
                color: 'white', fontSize: 18, fontWeight: 800, lineHeight: 1.2,
                marginBottom: 2,
              }}>
                {isRTL ? restaurant?.nameAr : restaurant?.name || t('app_name')}
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12, marginBottom: 8 }}>
                {isRTL ? restaurant?.taglineAr : restaurant?.tagline || ''}
              </p>
              <span className={`status-badge ${statusInfo.cls}`}>
                {statusInfo.dot && <span className="status-dot" />}
                {isRTL ? (statusInfo.label) : statusInfo.label}
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ── SEARCH BAR ─────────────────────────────────────── */}
      <div style={{ padding: '16px 16px 8px' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'var(--bg-card)', borderRadius: 'var(--border-radius-lg)',
          padding: '12px 16px', boxShadow: 'var(--shadow-sm)',
          border: '1.5px solid var(--border-color)',
        }}>
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
            <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
            <path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <input
            ref={searchRef}
            className="input"
            style={{ background: 'none', padding: 0, border: 'none', flex: 1 }}
            placeholder={t('search_menu')}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2 }}>
              ✕
            </button>
          )}
          <button style={{
            border: 'none', background: 'var(--bg-input)', cursor: 'pointer',
            borderRadius: 10, padding: '6px 8px', color: 'var(--text-secondary)',
          }}>
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24">
              <path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── CATEGORIES ─────────────────────────────────────── */}
      {categories.length > 0 && (
        <div style={{ overflowX: 'auto', padding: '8px 16px 12px', scrollbarWidth: 'none' }}>
          <div style={{ display: 'flex', gap: 8, width: 'max-content' }}>
            {categories.map((cat, i) => (
              <motion.button
                key={cat.id}
                initial={{ opacity: 0, x: isRTL ? 20 : -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => setActiveCategory(cat.id)}
                style={{
                  padding: '10px 20px',
                  borderRadius: 'var(--border-radius-full)',
                  border: 'none', cursor: 'pointer',
                  fontSize: 14, fontWeight: 600, fontFamily: 'inherit',
                  background: activeCategoryId === cat.id ? 'var(--text-primary)' : 'var(--bg-card)',
                  color: activeCategoryId === cat.id ? 'var(--text-inverse)' : 'var(--text-secondary)',
                  boxShadow: activeCategoryId === cat.id ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                  transition: 'all var(--transition-fast)',
                  whiteSpace: 'nowrap',
                }}
              >
                {isRTL ? cat.nameAr : cat.name}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* ── PRODUCT GRID ───────────────────────────────────── */}
      <div style={{ padding: '0 12px 24px' }}>
        {filteredProducts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
            <p style={{ fontSize: 16, fontWeight: 600 }}>لا توجد منتجات</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {filteredProducts.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <ProductCard
                  product={product}
                  restaurantStatus={restaurant?.status}
                  isRTL={isRTL}
                  onPress={() => navigate(`/product/${product.id}`)}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* ── UNAVAILABLE MODAL ──────────────────────────────── */}
      <AnimatePresence>
        {showUnavailableModal && restaurant?.status !== 'open' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setShowUnavailableModal(false)}
          >
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              className="modal-sheet"
              onClick={e => e.stopPropagation()}
            >
              <div className="modal-handle" />
              <div style={{ textAlign: 'center', padding: '8px 0 24px' }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>
                  {restaurant?.status === 'closed' ? '🔒' : restaurant?.status === 'busy' ? '⏳' : '☕'}
                </div>
                <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>
                  {t('restaurant_unavailable')}
                </h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 24, fontSize: 14 }}>
                  {restaurant?.status === 'busy' ? t('restaurant_busy') :
                   restaurant?.status === 'closed' ? t('restaurant_closed') :
                   t('restaurant_break')}
                </p>
                <button
                  className="btn btn-primary btn-full"
                  onClick={() => setShowUnavailableModal(false)}
                >
                  {t('continue_browsing')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="page-container">
      <div className="skeleton" style={{ height: 260 }} />
      <div style={{ padding: 16 }}>
        <div className="skeleton" style={{ height: 50, borderRadius: 16, marginBottom: 12 }} />
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 40, width: 80, borderRadius: 20 }} />)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="skeleton" style={{ height: 220, borderRadius: 20 }} />
          ))}
        </div>
      </div>
    </div>
  );
}
