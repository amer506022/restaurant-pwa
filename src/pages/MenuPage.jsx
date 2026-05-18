import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useMenuStore, useAppStore } from '../store/useStore';
import { getCategories, getProducts } from '../services/firestoreService';

export default function MenuPage() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const navigate = useNavigate();
  const { restaurantId } = useAppStore();
  const {
    categories, products,
    setCategories, setProducts,
    activeCategoryId, setActiveCategory,
    searchQuery, setSearchQuery,
  } = useMenuStore();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub1 = getCategories(restaurantId, (cats) => {
      setCategories(cats);
      if (cats.length > 0 && !activeCategoryId) setActiveCategory(cats[0].id);
      setLoading(false);
    });
    const unsub2 = getProducts(restaurantId, setProducts);
    return () => { unsub1(); unsub2(); };
  }, [restaurantId]);

  const filteredProducts = products.filter(p => {
    const matchCat = !activeCategoryId || p.categoryId === activeCategoryId;
    const matchQ = !searchQuery ||
      p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.nameAr?.includes(searchQuery);
    return matchCat && matchQ;
  });

  if (loading) {
    return (
      <div className="page-container" dir={isRTL ? 'rtl' : 'ltr'} style={{ padding: '16px' }}>
        <div className="skeleton" style={{ height: 48, borderRadius: 16, marginBottom: 12 }} />
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton" style={{ height: 38, width: 80, borderRadius: 20 }} />
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="skeleton" style={{ height: 220, borderRadius: 20 }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div style={{ padding: '20px 16px 8px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 900, marginBottom: 12 }}>
          {isRTL ? 'القائمة' : 'Menu'}
        </h1>
        {/* Search */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'var(--bg-card)', borderRadius: 'var(--border-radius-lg)',
          padding: '12px 16px', boxShadow: 'var(--shadow-sm)',
          border: '1.5px solid var(--border-color)', marginBottom: 4,
        }}>
          <svg width="18" height="18" fill="none" viewBox="0 0 24 24" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
            <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2" />
            <path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            className="input"
            style={{ background: 'none', padding: 0, border: 'none', flex: 1 }}
            placeholder={isRTL ? 'ابحث في القائمة...' : 'Search menu...'}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')}
              style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2 }}>
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Categories horizontal scroll */}
      {categories.length > 0 && (
        <div style={{ overflowX: 'auto', padding: '4px 16px 12px', scrollbarWidth: 'none' }}>
          <div style={{ display: 'flex', gap: 8, width: 'max-content' }}>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveCategory(null)}
              style={{
                padding: '10px 20px',
                borderRadius: 'var(--border-radius-full)',
                border: 'none', cursor: 'pointer',
                fontSize: 14, fontWeight: 600, fontFamily: 'inherit',
                background: !activeCategoryId ? 'var(--text-primary)' : 'var(--bg-card)',
                color: !activeCategoryId ? 'var(--text-inverse)' : 'var(--text-secondary)',
                boxShadow: !activeCategoryId ? 'var(--shadow-md)' : 'var(--shadow-sm)',
                transition: 'all var(--transition-fast)',
              }}
            >
              {isRTL ? 'الكل' : 'All'}
            </motion.button>
            {categories.map((cat, i) => (
              <motion.button
                key={cat.id}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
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
                  display: 'flex', alignItems: 'center', gap: 6,
                }}
              >
                {cat.icon && <span>{cat.icon}</span>}
                {isRTL ? cat.nameAr : cat.name}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Products grid */}
      <div style={{ padding: '0 12px 24px' }}>
        {filteredProducts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 56, marginBottom: 12 }}>🍽️</div>
            <p style={{ fontSize: 16, fontWeight: 700 }}>
              {isRTL ? 'لا توجد منتجات' : 'No products found'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {filteredProducts.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate(`/product/${product.id}`)}
                style={{
                  background: 'var(--bg-card)',
                  borderRadius: 20,
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-sm)',
                  cursor: 'pointer',
                  border: '1px solid var(--border-color)',
                }}
              >
                {/* Image */}
                <div style={{ position: 'relative', paddingTop: '75%', background: 'var(--bg-input)' }}>
                  {product.image && (
                    <img
                      src={product.image}
                      alt={isRTL ? product.nameAr : product.name}
                      style={{
                        position: 'absolute', inset: 0,
                        width: '100%', height: '100%', objectFit: 'cover',
                        filter: (!product.available || product.outOfStock) ? 'brightness(0.5)' : 'none',
                      }}
                    />
                  )}
                  {(!product.available || product.outOfStock) && (
                    <div style={{
                      position: 'absolute', inset: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <span style={{
                        background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
                        color: 'white', fontSize: 11, fontWeight: 700,
                        padding: '5px 12px', borderRadius: 8,
                      }}>
                        {isRTL ? 'نفد الكمية' : 'Out of Stock'}
                      </span>
                    </div>
                  )}
                </div>
                {/* Info */}
                <div style={{ padding: '10px 10px 12px' }}>
                  <h3 style={{
                    fontSize: 13, fontWeight: 700, marginBottom: 4, lineHeight: 1.3,
                    display: '-webkit-box', WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical', overflow: 'hidden',
                  }}>
                    {isRTL ? (product.nameAr || product.name) : (product.name || product.nameAr)}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 14, fontWeight: 800 }}>
                      ج.م {product.price}
                    </span>
                    {product.available && !product.outOfStock && (
                      <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)' }}>
                        {isRTL ? 'متوفر' : 'Available'}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}