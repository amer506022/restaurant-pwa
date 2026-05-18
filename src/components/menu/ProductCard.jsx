// src/components/menu/ProductCard.jsx
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useCartStore, useAppStore } from '../../store/useStore';
import toast from 'react-hot-toast';

export default function ProductCard({ product, restaurantStatus, isRTL, onPress }) {
  const { t } = useTranslation();
  const [imgLoaded, setImgLoaded] = useState(false);
  const addItem = useCartStore(s => s.addItem);

  const name = isRTL ? (product.nameAr || product.name) : (product.name || product.nameAr);
  const description = isRTL ? (product.descriptionAr || product.description) : (product.description || product.descriptionAr);
  const isOutOfStock = !product.available || product.outOfStock;
  const isRestaurantOpen = restaurantStatus === 'open';

  // ── Price display per product type ───────────────────────
  const getPriceDisplay = () => {
    const currency = 'ج.م';
    switch (product.priceType) {
      case 'weight_gram':
        return `${currency} ${product.price} / ${product.weightStep || 250}g`;
      case 'weight_kg':
        return `${currency} ${product.price} /كجم`;
      case 'size': {
        const defaultSize = product.sizes?.[0];
        return defaultSize
          ? `${isRTL ? 'من ' : 'From '}${currency} ${defaultSize.price}`
          : `${currency} ${product.price}`;
      }
      default: // piece
        return `${currency} ${product.price}`;
    }
  };

  // ── Weight badge on image ────────────────────────────────
  const getWeightBadge = () => {
    if (product.priceType === 'weight_gram' && product.weightStep) {
      return `${product.weightStep}g`;
    }
    if (product.priceType === 'weight_kg') return 'kg';
    return null;
  };

  // ── Size chips ────────────────────────────────────────────
  const getSizeChips = () => {
    if (product.priceType !== 'size' || !product.sizes?.length) return null;
    return product.sizes.map(s => ({
      key: s.key,
      label: s.key === 'S' ? t('small') : s.key === 'M' ? t('medium') : t('large'),
      short: s.key,
    }));
  };

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (isOutOfStock || !isRestaurantOpen) return;

    // For simple piece-based products, add directly
    if (product.priceType === 'piece') {
      addItem({
        productId: product.id,
        name: product.name,
        nameAr: product.nameAr,
        price: product.price,
        priceType: 'piece',
        quantity: 1,
        image: product.image,
      });
      toast.success(isRTL ? 'تمت الإضافة للسلة ✓' : 'Added to cart ✓', {
        duration: 1500,
        style: { fontFamily: 'inherit', fontSize: 14 },
      });
    } else {
      // For weight/size products, go to detail page
      onPress?.();
    }
  };

  const sizeChips = getSizeChips();
  const weightBadge = getWeightBadge();
  const currency = 'ج.م';

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      onClick={onPress}
      style={{
        background: 'var(--bg-card)',
        borderRadius: 20,
        overflow: 'hidden',
        boxShadow: 'var(--shadow-sm)',
        cursor: 'pointer',
        position: 'relative',
        border: '1px solid var(--border-color)',
      }}
    >
      {/* ── PRODUCT IMAGE ─────────────────────────────────── */}
      <div style={{ position: 'relative', paddingTop: '75%', background: 'var(--bg-input)' }}>
        {product.image && (
          <img
            src={product.image}
            alt={name}
            style={{
              position: 'absolute', inset: 0,
              width: '100%', height: '100%', objectFit: 'cover',
              opacity: imgLoaded ? 1 : 0, transition: 'opacity 0.3s',
              filter: isOutOfStock ? 'brightness(0.5)' : 'none',
            }}
            onLoad={() => setImgLoaded(true)}
          />
        )}

        {/* Out of Stock Overlay */}
        {isOutOfStock && (
          <div style={{
            position: 'absolute', inset: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <div style={{
              background: 'rgba(0,0,0,0.7)',
              backdropFilter: 'blur(4px)',
              borderRadius: 10,
              padding: '6px 14px',
              color: 'white',
              fontSize: 12,
              fontWeight: 700,
            }}>
              {t('out_of_stock')}
            </div>
          </div>
        )}

        {/* Weight badge */}
        {weightBadge && !isOutOfStock && (
          <div style={{
            position: 'absolute', bottom: 8, left: isRTL ? undefined : 8, right: isRTL ? 8 : undefined,
            background: 'rgba(255,255,255,0.9)',
            backdropFilter: 'blur(8px)',
            borderRadius: 8,
            padding: '3px 8px',
            fontSize: 11,
            fontWeight: 700,
            color: '#1A1A2E',
            display: 'flex', alignItems: 'center', gap: 3,
          }}>
            ⚖️ {weightBadge}
          </div>
        )}

        {/* Add button */}
        {!isOutOfStock && isRestaurantOpen && (
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={handleQuickAdd}
            style={{
              position: 'absolute', bottom: 8,
              right: isRTL ? undefined : 8,
              left: isRTL ? 8 : undefined,
              width: 34, height: 34,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.9)',
              backdropFilter: 'blur(8px)',
              border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            }}
          >
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24">
              <path d="M12 5v14M5 12h14" stroke="#1A1A2E" strokeWidth="2.5" strokeLinecap="round"/>
            </svg>
          </motion.button>
        )}
      </div>

      {/* ── PRODUCT INFO ──────────────────────────────────── */}
      <div style={{ padding: '10px 10px 12px' }}>
        {/* Size chips for size-based */}
        {sizeChips && (
          <div style={{ display: 'flex', gap: 4, marginBottom: 6, flexWrap: 'wrap' }}>
            {sizeChips.map((s, i) => (
              <span key={s.key} style={{
                padding: '3px 8px',
                borderRadius: 20,
                fontSize: 10,
                fontWeight: 600,
                background: i === 1 ? 'var(--text-primary)' : 'var(--bg-input)',
                color: i === 1 ? 'var(--text-inverse)' : 'var(--text-secondary)',
              }}>
                {s.label}
              </span>
            ))}
          </div>
        )}

        <h3 style={{
          fontSize: 13,
          fontWeight: 700,
          color: 'var(--text-primary)',
          marginBottom: 3,
          lineHeight: 1.3,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {name}
        </h3>

        {description && (
          <p style={{
            fontSize: 11,
            color: 'var(--text-muted)',
            marginBottom: 6,
            lineHeight: 1.4,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}>
            {description}
          </p>
        )}

        {/* Price & Availability */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
          <span style={{
            fontSize: 14,
            fontWeight: 800,
            color: 'var(--text-primary)',
          }}>
            {getPriceDisplay()}
          </span>
          {!isOutOfStock && (
            <span style={{
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--accent-primary)',
            }}>
              {t('available')}
            </span>
          )}
        </div>

        {/* Category Tag */}
        {product.categoryName && (
          <div style={{
            marginTop: 6,
            display: 'inline-block',
            background: 'var(--bg-input)',
            borderRadius: 6,
            padding: '2px 8px',
            fontSize: 10,
            color: 'var(--text-secondary)',
            fontWeight: 500,
          }}>
            {isRTL ? product.categoryNameAr : product.categoryName}
          </div>
        )}
      </div>
    </motion.div>
  );
}
