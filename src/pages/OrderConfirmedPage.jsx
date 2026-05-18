// src/pages/OrderConfirmedPage.jsx
import React, { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAppStore } from '../store/useStore';

export default function OrderConfirmedPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const orderNumber = params.get('orderNumber');
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const { restaurant } = useAppStore();

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', padding: 32,
      background: 'var(--bg-primary)',
    }}>
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', duration: 0.6 }}
        style={{ textAlign: 'center', maxWidth: 320 }}
      >
        {/* Success animation */}
        <div style={{
          width: 100, height: 100, borderRadius: '50%',
          background: 'var(--accent-primary-light)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 24px',
          boxShadow: '0 0 0 20px rgba(46,204,113,0.08)',
        }}>
          <span style={{ fontSize: 48 }}>✓</span>
        </div>

        <h1 style={{ fontSize: 26, fontWeight: 900, marginBottom: 8, color: 'var(--accent-primary)' }}>
          {isRTL ? 'تم تقديم طلبك!' : t('order_placed')}
        </h1>

        <div style={{
          background: 'var(--bg-card)', borderRadius: 16, padding: '16px 20px',
          marginBottom: 20, boxShadow: 'var(--shadow-md)',
        }}>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>
            {isRTL ? 'رقم الطلب' : t('order_number')}
          </p>
          <p style={{ fontSize: 28, fontWeight: 900, letterSpacing: 2, color: 'var(--text-primary)' }}>
            #{orderNumber}
          </p>
        </div>

        <div style={{
          background: 'rgba(37,211,102,0.1)', borderRadius: 14, padding: '12px 16px',
          marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontSize: 24 }}>📱</span>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', textAlign: 'start', lineHeight: 1.5 }}>
            {isRTL ? t('invoice_sent') : t('invoice_sent')}
          </p>
        </div>

        {restaurant?.defaultDeliveryTime && (
          <div style={{
            background: 'var(--bg-card)', borderRadius: 14, padding: '12px 16px',
            marginBottom: 24,
          }}>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>
              {isRTL ? 'الوقت المتوقع للتوصيل' : t('estimated_delivery')}
            </p>
            <p style={{ fontSize: 18, fontWeight: 800 }}>
              ⏱ {restaurant.defaultDeliveryTime} {isRTL ? 'دقيقة' : t('minutes')}
            </p>
          </div>
        )}

        <button
          className="btn btn-primary btn-full btn-lg"
          onClick={() => navigate('/')}
        >
          {isRTL ? 'العودة للقائمة' : 'Back to Menu'}
        </button>
      </motion.div>
    </div>
  );
}
