// src/pages/ProductDetailPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useMenuStore, useCartStore, useAppStore } from '../store/useStore';
import toast from 'react-hot-toast';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const products = useMenuStore(s => s.products);
  const { restaurant } = useAppStore();
  const addItem = useCartStore(s => s.addItem);

  const product = products.find(p => p.id === id);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState(null);
  const [weight, setWeight] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [notes, setNotes] = useState('');
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    if (product) {
      // Set defaults
      if (product.priceType === 'size' && product.sizes?.length) {
        setSelectedSize(product.sizes[0]);
      }
      if (product.priceType === 'weight_gram' || product.priceType === 'weight_kg') {
        setWeight(product.minWeight || product.weightStep || 100);
      }
    }
  }, [product]);

  if (!product) {
    return (
      <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
        <p>المنتج غير موجود</p>
        <button className="btn btn-primary" onClick={() => navigate(-1)} style={{ marginTop: 16 }}>
          {isRTL ? 'رجوع' : 'Back'}
        </button>
      </div>
    );
  }

  const name = isRTL ? (product.nameAr || product.name) : (product.name || product.nameAr);
  const description = isRTL ? (product.descriptionAr || product.description) : (product.description || product.descriptionAr);
  const currency = 'ج.م';
  const isRestaurantOpen = restaurant?.status === 'open';
  const isOutOfStock = !product.available || product.outOfStock;

  // ── Calculate total price ─────────────────────────────────
  const calculatePrice = () => {
    let base = product.price;
    if (product.priceType === 'size' && selectedSize) {
      base = selectedSize.price;
    }
    const addonsTotal = selectedAddons.reduce((s, a) => s + (a.price || 0), 0);

    if (product.priceType === 'weight_gram') {
      // price per weightStep grams
      const step = product.weightStep || 250;
      return ((base / step) * (weight || step) * quantity) + addonsTotal;
    }
    if (product.priceType === 'weight_kg') {
      return (base * ((weight || 1000) / 1000) * quantity) + addonsTotal;
    }
    return base * quantity + addonsTotal;
  };

  const totalPrice = calculatePrice();

  // ── Weight step handler ───────────────────────────────────
  const handleWeightStep = (step) => {
    const min = product.minWeight || product.weightStep || 100;
    const newWeight = (weight || min) + step;
    if (newWeight >= min) setWeight(newWeight);
  };

  const toggleAddon = (addon) => {
    setSelectedAddons(prev =>
      prev.find(a => a.id === addon.id)
        ? prev.filter(a => a.id !== addon.id)
        : [...prev, addon]
    );
  };

  const handleAddToCart = () => {
    if (isOutOfStock || !isRestaurantOpen) {
      toast.error(t('error_restaurant_unavailable'));
      return;
    }
    if ((product.priceType === 'weight_gram' || product.priceType === 'weight_kg') && weight < (product.minWeight || 0)) {
      toast.error(`${t('error_min_weight')} ${product.minWeight}g`);
      return;
    }

    addItem({
      productId: product.id,
      name: product.name,
      nameAr: product.nameAr,
      price: product.priceType === 'size' ? (selectedSize?.price || product.price) : product.price,
      priceType: product.priceType,
      quantity,
      size: selectedSize?.key,
      sizeLabel: selectedSize?.label,
      weight,
      weightUnit: product.priceType === 'weight_kg' ? 'kg' : 'gram',
      weightStep: product.weightStep,
      addons: selectedAddons,
      notes,
      image: product.image,
      totalPrice,
    });

    toast.success(isRTL ? 'تمت الإضافة إلى السلة ✓' : 'Added to cart ✓');
    navigate(-1);
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: 'var(--bg-primary)', minHeight: '100vh', paddingBottom: 120 }}>

      {/* ── HERO IMAGE ─────────────────────────────────────── */}
      <div style={{ position: 'relative', height: 320 }}>
        <div style={{
          width: '100%', height: '100%',
          background: product.image ? 'transparent' : 'linear-gradient(135deg, #1a1a2e, #0f3460)',
        }}>
          {product.image && (
            <img
              src={product.image}
              alt={name}
              style={{ width: '100%', height: '100%', objectFit: 'cover',
                opacity: imgLoaded ? 1 : 0, transition: 'opacity 0.4s',
              }}
              onLoad={() => setImgLoaded(true)}
            />
          )}
        </div>

        {/* Bottom gradient */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 120,
          background: 'linear-gradient(to top, var(--bg-primary), transparent)',
        }} />

        {/* Back button */}
        <button
          onClick={() => navigate(-1)}
          style={{
            position: 'absolute', top: 16, left: isRTL ? undefined : 16, right: isRTL ? 16 : undefined,
            width: 40, height: 40, borderRadius: '50%',
            background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(10px)',
            border: 'none', cursor: 'pointer', color: 'white',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
            <path d={isRTL ? "M9 18l6-6-6-6" : "M15 18l-6-6 6-6"} stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
        </button>

        {/* Price + availability badge */}
        <div style={{
          position: 'absolute', bottom: 20,
          right: isRTL ? undefined : 16, left: isRTL ? 16 : undefined,
        }}>
          <div style={{
            background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(10px)',
            borderRadius: 14, padding: '8px 14px', textAlign: isRTL ? 'right' : 'left',
          }}>
            <div style={{ color: 'white', fontSize: 20, fontWeight: 800 }}>
              {currency} {totalPrice.toFixed(2)}
            </div>
            {!isOutOfStock && (
              <div style={{ color: '#2ECC71', fontSize: 12, fontWeight: 600 }}>
                ● {isRTL ? 'متوفر' : 'Available'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── CONTENT CARD ───────────────────────────────────── */}
      <div style={{ padding: '0 16px' }}>

        {/* Product Name & Description */}
        <div style={{ marginBottom: 20 }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4 }}>
            {t('product_details')}
          </p>
          <h1 style={{ fontSize: 22, fontWeight: 900, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <span>{name}</span>
          </h1>
          {description && (
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>{description}</p>
          )}
        </div>

        <div className="divider" />

        {/* ── CUSTOMIZATION ─────────────────────────────────── */}
        <div style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: 0.8, textTransform: 'uppercase' }}>
              Customization
            </p>
            {/* Quantity Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button onClick={() => setQuantity(q => Math.max(1, q - 1))}
                style={{ width: 32, height: 32, borderRadius: '50%', border: '1.5px solid var(--border-color)', background: 'var(--bg-card)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)' }}>
                −
              </button>
              <span style={{ fontSize: 18, fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{quantity}</span>
              <button onClick={() => setQuantity(q => q + 1)}
                style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: 'var(--text-primary)', cursor: 'pointer', fontSize: 18, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-inverse)' }}>
                +
              </button>
            </div>
          </div>

          {/* ── WEIGHT SELECTOR (gram or kg only) ──────────── */}
          {(product.priceType === 'weight_gram' || product.priceType === 'weight_kg') && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>
                {t('weight_selector')}
              </p>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                {/* Manual input */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: 'var(--bg-input)', borderRadius: 12,
                  padding: '10px 14px', flex: 1,
                  border: '1.5px solid var(--accent-primary)',
                }}>
                  <input
                    type="number"
                    value={weight || ''}
                    onChange={e => setWeight(Math.max(product.minWeight || 0, Number(e.target.value)))}
                    style={{
                      border: 'none', background: 'none', fontFamily: 'inherit',
                      fontSize: 16, fontWeight: 700, color: 'var(--text-primary)',
                      width: '100%', outline: 'none',
                    }}
                  />
                  <span style={{ color: 'var(--text-muted)', fontSize: 13, fontWeight: 600 }}>
                    {product.priceType === 'weight_kg' ? 'kg' : 'g'}
                  </span>
                </div>

                {/* Step buttons */}
                <div style={{ display: 'flex', gap: 6 }}>
                  {[product.weightStep || 100, (product.weightStep || 100) * 1.5, (product.weightStep || 100) * 2]
                    .map(step => (
                      <button
                        key={step}
                        onClick={() => setWeight(step)}
                        style={{
                          padding: '10px 12px', borderRadius: 12, border: 'none', cursor: 'pointer',
                          background: weight === step ? 'var(--text-primary)' : 'var(--bg-input)',
                          color: weight === step ? 'var(--text-inverse)' : 'var(--text-secondary)',
                          fontSize: 12, fontWeight: 700, fontFamily: 'inherit',
                        }}>
                        {step}g
                      </button>
                    ))}
                </div>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {t('min_weight')}: {product.minWeight || product.weightStep || 100}g
                {isRTL && <span>  الحد الأدنى: {product.minWeight || product.weightStep || 100} جم</span>}
              </p>
            </motion.div>
          )}

          {/* ── SIZE SELECTOR (size only) ─────────────────── */}
          {product.priceType === 'size' && product.sizes?.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>{t('size_selector')}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                {product.sizes.map(size => (
                  <button
                    key={size.key}
                    onClick={() => setSelectedSize(size)}
                    style={{
                      flex: 1, padding: '12px 8px', borderRadius: 14,
                      border: selectedSize?.key === size.key ? '2px solid var(--accent-primary)' : '1.5px solid var(--border-color)',
                      background: selectedSize?.key === size.key ? 'var(--accent-primary-light)' : 'var(--bg-input)',
                      cursor: 'pointer', fontFamily: 'inherit',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
                    }}>
                    <span style={{
                      fontSize: 13, fontWeight: 700,
                      color: selectedSize?.key === size.key ? 'var(--accent-primary)' : 'var(--text-primary)',
                    }}>
                      {size.key === 'S' ? t('small') : size.key === 'M' ? t('medium') : t('large')}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {currency} {size.price}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── ADD-ONS ───────────────────────────────────── */}
          {product.addons?.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>{t('addons')}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {product.addons.map(addon => {
                  const checked = selectedAddons.find(a => a.id === addon.id);
                  return (
                    <button
                      key={addon.id}
                      onClick={() => toggleAddon(addon)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '12px 14px', borderRadius: 14,
                        background: 'var(--bg-input)', border: 'none', cursor: 'pointer',
                        fontFamily: 'inherit', textAlign: isRTL ? 'right' : 'left',
                      }}>
                      <div style={{
                        width: 22, height: 22, borderRadius: 6,
                        background: checked ? 'var(--accent-primary)' : 'transparent',
                        border: checked ? 'none' : '2px solid var(--border-color)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        {checked && <span style={{ color: 'white', fontSize: 13, fontWeight: 700 }}>✓</span>}
                      </div>
                      <span style={{ flex: 1, fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>
                        {isRTL ? addon.nameAr : addon.name}
                      </span>
                      {addon.price > 0 && (
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                          +{currency}{addon.price}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── NOTES ────────────────────────────────────── */}
          <div style={{ marginBottom: 20 }}>
            <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>{t('notes')}</p>
            <textarea
              className="input"
              placeholder={t('add_instructions')}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              style={{ resize: 'none', lineHeight: 1.6, textAlign: isRTL ? 'right' : 'left' }}
            />
          </div>
        </div>
      </div>

      {/* ── STICKY ADD TO CART ─────────────────────────────── */}
      <div style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 480,
        background: 'var(--bg-secondary)',
        borderTop: '1px solid var(--border-color)',
        padding: '12px 16px 24px',
        display: 'flex', alignItems: 'center', gap: 12,
        zIndex: 100,
      }}>
        <div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 500 }}>{isRTL ? 'الإجمالي' : 'Total'}</p>
          <p style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
            {currency} {totalPrice.toFixed(2)}
          </p>
        </div>
        <button
          className={`btn btn-primary btn-full ${(isOutOfStock || !isRestaurantOpen) ? 'btn:disabled' : ''}`}
          onClick={handleAddToCart}
          disabled={isOutOfStock || !isRestaurantOpen}
          style={{ flex: 1, fontSize: 16 }}
        >
          {isRTL ? 'إضافة إلى السلة' : t('add_to_cart')}
        </button>
      </div>
    </div>
  );
}
