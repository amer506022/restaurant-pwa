// src/pages/CartPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useCartStore, useAppStore, useCustomerStore } from '../store/useStore';
import { validateCoupon, getDeliveryPricingLive } from '../services/firestoreService';
import toast from 'react-hot-toast';

export default function CartPage() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const navigate = useNavigate();
  const { items, removeItem, updateQuantity, getTotal, clearCart } = useCartStore();
  const { restaurantId, restaurant, settings } = useAppStore();
  const customer = useCustomerStore();

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [deliveryPricing, setDeliveryPricing] = useState({ cities: {} });
  const currency = 'ج.م';

  useEffect(() => {
    const unsub = getDeliveryPricingLive(restaurantId, setDeliveryPricing);
    return unsub;
  }, [restaurantId]);

  const subtotal = getTotal();
  const activeAddress = customer.getActiveAddress();
  const deliveryFee = activeAddress?.area
    ? (deliveryPricing.cities?.[activeAddress.city]?.areas?.[activeAddress.area] || deliveryPricing.cities?.[activeAddress.city]?.default || 0)
    : 0;

  const discount = appliedCoupon
    ? (appliedCoupon.type === 'percent' ? subtotal * (appliedCoupon.value / 100) : appliedCoupon.value)
    : 0;

  const total = Math.max(0, subtotal - discount + deliveryFee);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const coupon = await validateCoupon(restaurantId, couponCode);
      if (coupon) {
        setAppliedCoupon(coupon);
        toast.success(t('coupon_applied'));
      } else {
        toast.error(t('coupon_invalid'));
      }
    } catch { toast.error(t('coupon_invalid')); }
    setCouponLoading(false);
  };

  if (items.length === 0) {
    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="page-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', padding: 32 }}>
        <div style={{ fontSize: 72, marginBottom: 16 }}>🛒</div>
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>{t('cart_empty')}</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>{t('cart_empty_desc')}</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>{isRTL ? 'تصفح القائمة' : 'Browse Menu'}</button>
      </div>
    );
  }

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="page-container">
      {/* Header */}
      <div style={{ padding: '20px 16px 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h1 style={{ fontSize: 22, fontWeight: 900 }}>{isRTL ? 'السلة' : 'Cart'}</h1>
        <button onClick={() => { clearCart(); toast.success(isRTL ? 'تم مسح السلة' : 'Cart cleared'); }}
          style={{ border: 'none', background: 'var(--accent-danger-light)', color: 'var(--accent-danger)', borderRadius: 10, padding: '6px 12px', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>
          {isRTL ? 'مسح الكل' : 'Clear All'}
        </button>
      </div>

      <div style={{ padding: '0 16px' }}>

        {/* Cart Items */}
        <AnimatePresence>
          {items.map(item => (
            <motion.div key={item.id}
              initial={{ opacity: 0, x: isRTL ? 20 : -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isRTL ? -40 : 40, height: 0, marginBottom: 0 }}
              style={{
                background: 'var(--bg-card)', borderRadius: 16,
                padding: 12, marginBottom: 10,
                display: 'flex', gap: 12, alignItems: 'center',
                boxShadow: 'var(--shadow-sm)',
              }}>
              {item.image && (
                <img src={item.image} alt="" style={{ width: 60, height: 60, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }} />
              )}
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 14, fontWeight: 700, marginBottom: 2 }}>
                  {isRTL ? item.nameAr : item.name}
                  {item.size && <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}> ({item.sizeLabel || item.size})</span>}
                  {item.weight && <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}> {item.weight}g</span>}
                </p>
                {item.addons?.length > 0 && (
                  <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    + {item.addons.map(a => isRTL ? a.nameAr : a.name).join(', ')}
                  </p>
                )}
                <p style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>
                  {currency} {(item.totalPrice || item.price * item.quantity).toFixed(2)}
                </p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <button onClick={() => updateQuantity(item.id, item.quantity + 1)}
                  style={{ width: 28, height: 28, borderRadius: '50%', border: 'none', background: 'var(--text-primary)', color: 'var(--text-inverse)', cursor: 'pointer', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  +
                </button>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{item.quantity}</span>
                <button onClick={() => updateQuantity(item.id, item.quantity - 1)}
                  style={{ width: 28, height: 28, borderRadius: '50%', border: '1.5px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  −
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        <div className="divider" />

        {/* Coupon */}
        <div style={{ marginBottom: 16 }}>
          <p className="section-title">{isRTL ? 'رمز الكوبون' : t('coupon_code')}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="input"
              placeholder={isRTL ? 'أدخل رمز الخصم' : 'Enter coupon code'}
              value={couponCode}
              onChange={e => setCouponCode(e.target.value.toUpperCase())}
              disabled={!!appliedCoupon}
              style={{ flex: 1, textAlign: isRTL ? 'right' : 'left' }}
            />
            <button
              className={`btn ${appliedCoupon ? 'btn-ghost' : 'btn-secondary'}`}
              onClick={appliedCoupon ? () => { setAppliedCoupon(null); setCouponCode(''); } : handleApplyCoupon}
              disabled={couponLoading}
            >
              {appliedCoupon ? '✕' : (couponLoading ? '...' : t('apply'))}
            </button>
          </div>
          {appliedCoupon && (
            <p style={{ fontSize: 12, color: 'var(--accent-primary)', marginTop: 6, fontWeight: 600 }}>
              ✓ {t('coupon_applied')} — {appliedCoupon.type === 'percent' ? `${appliedCoupon.value}%` : `${currency}${appliedCoupon.value}`} {isRTL ? 'خصم' : 'off'}
            </p>
          )}
        </div>

        {/* Order Summary */}
        <div style={{ background: 'var(--bg-card)', borderRadius: 16, padding: '16px', marginBottom: 16, boxShadow: 'var(--shadow-sm)' }}>
          <p className="section-title">{isRTL ? 'ملخص الطلب' : t('order_summary')}</p>
          <Row label={isRTL ? 'قيمة المنتجات' : t('subtotal')} value={`${currency} ${subtotal.toFixed(2)}`} />
          {discount > 0 && <Row label={isRTL ? 'خصم' : t('discount')} value={`-${currency} ${discount.toFixed(2)}`} color="var(--accent-primary)" />}
          <Row label={isRTL ? 'رسوم التوصيل' : t('delivery_fee')} value={deliveryFee > 0 ? `${currency} ${deliveryFee.toFixed(2)}` : (isRTL ? 'سيتم تحديده' : 'TBD')} />
          <div className="divider" />
          <Row label={isRTL ? 'المجموع الكلي' : t('total')} value={`${currency} ${total.toFixed(2)}`} bold />
        </div>

        {/* Checkout Button */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          className="btn btn-secondary btn-full btn-lg"
          onClick={() => navigate('/checkout')}
          style={{ marginBottom: 16 }}
        >
          {isRTL ? 'إتمام الطلب' : t('checkout')} ←
        </motion.button>
      </div>
    </div>
  );
}

function Row({ label, value, bold, color }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
      <span style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: bold ? 700 : 400 }}>{label}</span>
      <span style={{ fontSize: bold ? 17 : 14, fontWeight: bold ? 800 : 600, color: color || 'var(--text-primary)' }}>{value}</span>
    </div>
  );
}
