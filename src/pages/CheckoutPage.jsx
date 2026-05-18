// src/pages/CheckoutPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useCartStore, useCustomerStore, useAppStore } from '../store/useStore';
import {
  getDeliveryPricingLive, createOrder, validateCoupon,
  saveCustomerData, verifyOTP, saveOTP, checkAntiSpam, incrementCouponUsage
} from '../services/firestoreService';
import toast from 'react-hot-toast';

export default function CheckoutPage() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const navigate = useNavigate();
  const { items, getTotal, clearCart } = useCartStore();
  const customer = useCustomerStore();
  const { restaurantId, restaurant, settings } = useAppStore();
  const currency = 'ج.م';

  // ── OTP مفعّل/معطّل من إعدادات الأدمن ─────────────────────
  const otpEnabled = settings?.otpEnabled !== false; // افتراضي: مفعّل

  // ── Form State ────────────────────────────────────────────
  const [name, setName] = useState(customer.name || '');
  const [phone, setPhone] = useState(customer.phone || '');
  const [whatsapp, setWhatsapp] = useState(customer.whatsapp || '');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [building, setBuilding] = useState('');
  const [apartment, setApartment] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [activeAddressType, setActiveAddressType] = useState('home');

  // ── OTP State ─────────────────────────────────────────────
  const [otpSent, setOtpSent] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [otpValue, setOtpValue] = useState(['', '', '', '', '']);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpLoading, setOtpLoading] = useState(false);
  const otpRefs = useRef([]);

  // ── Delivery ──────────────────────────────────────────────
  const [deliveryPricing, setDeliveryPricing] = useState({ cities: {} });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsub = getDeliveryPricingLive(restaurantId, setDeliveryPricing);
    return unsub;
  }, [restaurantId]);

  // Autofill saved address
  useEffect(() => {
    const saved = customer.addresses.find(a => a.type === activeAddressType);
    if (saved) {
      setCity(saved.city || '');
      setArea(saved.area || '');
      setBuilding(saved.building || '');
      setApartment(saved.apartment || '');
    }
  }, [activeAddressType]);

  // Countdown for OTP resend
  useEffect(() => {
    if (otpCooldown > 0) {
      const timer = setTimeout(() => setOtpCooldown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [otpCooldown]);

  const cities = Object.keys(deliveryPricing.cities || {});
  const areas = city ? Object.keys(deliveryPricing.cities?.[city]?.areas || {}) : [];
  const deliveryFee = area
    ? (deliveryPricing.cities?.[city]?.areas?.[area] || deliveryPricing.cities?.[city]?.default || 0)
    : 0;

  const subtotal = getTotal();
  const discount = appliedCoupon
    ? (appliedCoupon.type === 'percent'
      ? subtotal * (appliedCoupon.value / 100)
      : appliedCoupon.value)
    : 0;
  const total = Math.max(0, subtotal - discount + deliveryFee);

  // Payment methods from settings
  const enableCash = settings?.paymentCash !== false;
  const enableOnline = settings?.paymentOnline === true;

  // ── OTP Send ──────────────────────────────────────────────
  const handleSendOTP = async () => {
    if (!whatsapp || whatsapp.length < 10) {
      toast.error(isRTL ? 'يرجى إدخال رقم واتساب صحيح' : 'Enter valid WhatsApp number');
      return;
    }
    setOtpLoading(true);
    try {
      // Generate 5-digit OTP
      const otp = Math.floor(10000 + Math.random() * 90000).toString();
      await saveOTP(whatsapp, otp);

      // In production: send via WhatsApp API (Twilio, etc.)
      // For demo: show OTP in toast (REMOVE IN PRODUCTION)
      toast.success(`OTP: ${otp} (Demo - sent to WhatsApp in production)`, { duration: 10000 });

      setOtpSent(true);
      setOtpCooldown(120); // 2 min cooldown
    } catch (e) { toast.error('Failed to send OTP'); }
    setOtpLoading(false);
  };

  const handleOTPInput = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otpValue];
    newOtp[index] = value.slice(-1);
    setOtpValue(newOtp);
    if (value && index < 4) otpRefs.current[index + 1]?.focus();
  };

  const handleOTPKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpValue[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async () => {
    const code = otpValue.join('');
    if (code.length < 5) { toast.error(isRTL ? 'أدخل الرمز كاملاً' : 'Enter full code'); return; }
    setOtpLoading(true);
    try {
      const ok = await verifyOTP(whatsapp, code);
      if (ok) {
        setOtpVerified(true);
        toast.success(isRTL ? 'تم التحقق بنجاح ✓' : 'Verified ✓');
      } else {
        toast.error(isRTL ? 'رمز خاطئ' : 'Invalid code');
      }
    } catch { toast.error('Verification failed'); }
    setOtpLoading(false);
  };

  // ── Submit Order ──────────────────────────────────────────
  const handleSubmit = async () => {
    if (restaurant?.status && restaurant.status !== 'open') { toast.error(t('error_restaurant_unavailable')); return; }
    if (!name || !phone || !whatsapp) { toast.error(t('error_fill_required')); return; }
    if (!city) { toast.error(t('error_select_city')); return; }
    if (areas.length > 0 && !area) { toast.error(t('error_select_area')); return; }
    if (otpEnabled && !otpVerified) { toast.error(t('error_verify_otp')); return; }

    // Anti-spam
    const orderCount = await checkAntiSpam(restaurantId, phone);
    const maxOrders = settings?.maxOrdersPerHour || 5;
    if (orderCount >= maxOrders) { toast.error(t('error_spam')); return; }

    setSubmitting(true);
    try {
      // Save customer data
      await saveCustomerData(restaurantId, phone, { name, phone, whatsapp,
        addresses: [{ type: activeAddressType, city, area, building, apartment }]
      });
      customer.setCustomer({ name, phone, whatsapp });
      customer.addAddress({ type: activeAddressType, city, area, building, apartment });

      // Create order
      const orderData = {
        customerName: name,
        customerPhone: phone,
        customerWhatsapp: whatsapp,
        items: items.map(i => ({
          productId: i.productId,
          name: i.name,
          nameAr: i.nameAr,
          price: i.price,
          quantity: i.quantity,
          size: i.size,
          weight: i.weight,
          addons: i.addons,
          notes: i.notes,
          totalPrice: i.totalPrice,
        })),
        deliveryAddress: { city, area, building, apartment, notes: deliveryNotes, type: activeAddressType },
        paymentMethod,
        subtotal,
        deliveryFee,
        total,
        estimatedDelivery: restaurant?.defaultDeliveryTime || 45,
        restaurantId,
      };

      const { id: orderId, orderNumber } = await createOrder(restaurantId, orderData);

      // Increment coupon usage if applied
      if (appliedCoupon?.id) {
        await incrementCouponUsage(restaurantId, appliedCoupon.id);
      }

      // Send WhatsApp invoice (via URL scheme / API in production)
      const invoiceText = generateInvoice(orderData, orderNumber, isRTL);
      const waUrl = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(invoiceText)}`;
      window.open(waUrl, '_blank');

      clearCart();
      navigate(`/order-confirmed/${orderId}?orderNumber=${orderNumber}`);
    } catch (e) {
    console.error('ORDER ERROR:', e);
  console.error('ERROR CODE:', e.code);
  console.error('ERROR MESSAGE:', e.message);
  toast.error(isRTL ? 'فشل إرسال الطلب، حاول مرة أخرى' : 'Failed to place order');    }
    setSubmitting(false);
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="page-container">
      {/* Header */}
      <div style={{ padding: '20px 16px 8px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => navigate(-1)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-primary)', padding: 4 }}>
          <svg width="24" height="24" fill="none" viewBox="0 0 24 24">
            <path d={isRTL ? "M9 18l6-6-6-6" : "M15 18l-6-6 6-6"} stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
        </button>
        <h1 style={{ fontSize: 22, fontWeight: 900 }}>{isRTL ? 'إتمام الطلب' : t('checkout')}</h1>
        <svg width="20" height="20" fill="none" viewBox="0 0 24 24" style={{ color: 'var(--text-muted)', marginInlineStart: 'auto' }}>
          <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2"/>
        </svg>
      </div>

      <div style={{ padding: '0 16px' }}>

        {/* ── CART SUMMARY ───────────────────────────────────── */}
        <Section title={isRTL ? 'ملخص السلة' : 'Cart Summary'}>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
            {items.map(item => (
              <div key={item.id} style={{
                background: 'var(--bg-input)', borderRadius: 12, padding: '10px 12px',
                flexShrink: 0, minWidth: 140,
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                {item.image && <img src={item.image} alt="" style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />}
                <div>
                  <p style={{ fontSize: 12, fontWeight: 700 }}>{isRTL ? item.nameAr : item.name}</p>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.quantity} × {currency}{item.price}</p>
                  <p style={{ fontSize: 13, fontWeight: 800 }}>{currency}{(item.totalPrice || item.price * item.quantity).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Row label={isRTL ? 'قيمة المنتجات' : t('subtotal')} value={`${currency} ${subtotal.toFixed(2)}`} />
            <Row label={isRTL ? 'رسوم التوصيل' : t('delivery_fee')} value={deliveryFee > 0 ? `${currency} ${deliveryFee.toFixed(2)}` : (isRTL ? 'سيتم تحديده' : 'TBD')} />
            <div className="divider" />
            <Row label={isRTL ? 'المجموع الكلي' : t('total')} value={`${currency} ${total.toFixed(2)}`} bold />
          </div>
        </Section>

        {/* ── PAYMENT METHOD ─────────────────────────────────── */}
        <Section title={isRTL ? 'طريقة الدفع' : t('payment_method')}>
          <div style={{ display: 'flex', gap: 8 }}>
            {enableCash && (
              <PayBtn active={paymentMethod === 'cash'} onClick={() => setPaymentMethod('cash')}
                icon="💵" label={isRTL ? 'نقداً عند الاستلام' : t('cash_on_delivery')} />
            )}
            {enableOnline && (
              <PayBtn active={paymentMethod === 'online'} onClick={() => setPaymentMethod('online')}
                icon="💳" label={isRTL ? 'دفع أونلاين' : t('online_payment')} />
            )}
          </div>
        </Section>

        {/* ── DELIVERY ADDRESS ───────────────────────────────── */}
        <Section title={isRTL ? 'عنوان التوصيل' : t('delivery_address')}>
          {/* Saved addresses */}
          {customer.addresses.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>{isRTL ? 'عناوين محفوظة' : t('saved_addresses')}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                {['home', 'work', 'custom'].map(type => {
                  const icons = { home: '🏠', work: '🏢', custom: '📍' };
                  const labels = { home: isRTL ? 'المنزل' : 'Home', work: isRTL ? 'العمل' : 'Work', custom: isRTL ? 'مخصص' : 'Custom' };
                  const hasSaved = customer.addresses.find(a => a.type === type);
                  return (
                    <button key={type} onClick={() => setActiveAddressType(type)}
                      style={{
                        flex: 1, padding: '10px 6px', borderRadius: 12, border: 'none', cursor: 'pointer',
                        background: activeAddressType === type ? 'var(--accent-primary-light)' : 'var(--bg-input)',
                        border: activeAddressType === type ? '1.5px solid var(--accent-primary)' : '1.5px solid transparent',
                        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                        fontFamily: 'inherit',
                      }}>
                      <span style={{ fontSize: 18 }}>{icons[type]}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: activeAddressType === type ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>
                        {labels[type]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {cities.length > 0 ? (
              <select className="input" value={city} onChange={e => { setCity(e.target.value); setArea(''); }}
                style={{ textAlign: isRTL ? 'right' : 'left' }}>
                <option value="">{isRTL ? 'المدينة' : t('city')}</option>
                {cities.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            ) : (
              <input className="input" placeholder={isRTL ? 'المدينة' : t('city')} value={city} onChange={e => setCity(e.target.value)} style={{ textAlign: isRTL ? 'right' : 'left' }} />
            )}
            {areas.length > 0 ? (
              <select className="input" value={area} onChange={e => setArea(e.target.value)}
                style={{ textAlign: isRTL ? 'right' : 'left' }}>
                <option value="">{isRTL ? 'المنطقة' : t('area')}</option>
                {areas.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            ) : (
              <input className="input" placeholder={isRTL ? 'المنطقة' : t('area')} value={area} onChange={e => setArea(e.target.value)} style={{ textAlign: isRTL ? 'right' : 'left' }} />
            )}
            <input className="input" placeholder={isRTL ? 'المبنى' : t('building')} value={building} onChange={e => setBuilding(e.target.value)} style={{ textAlign: isRTL ? 'right' : 'left' }} />
            <input className="input" placeholder={isRTL ? 'الشقة' : t('apartment')} value={apartment} onChange={e => setApartment(e.target.value)} style={{ textAlign: isRTL ? 'right' : 'left' }} />
          </div>
          <input className="input" placeholder={isRTL ? 'ملاحظات التوصيل' : t('delivery_notes')} value={deliveryNotes} onChange={e => setDeliveryNotes(e.target.value)} style={{ marginTop: 8, textAlign: isRTL ? 'right' : 'left' }} />
        </Section>

        {/* ── CUSTOMER INFO ──────────────────────────────────── */}
        <Section title={isRTL ? 'بيانات العميل' : t('customer_info')}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input className="input" placeholder={isRTL ? 'الاسم' : t('customer_name')} value={name} onChange={e => setName(e.target.value)} style={{ textAlign: isRTL ? 'right' : 'left' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input className="input" placeholder={isRTL ? 'رقم الهاتف' : t('phone_number')} value={phone} onChange={e => setPhone(e.target.value)} type="tel" style={{ textAlign: isRTL ? 'right' : 'left' }} />
              <input className="input" placeholder={isRTL ? 'رقم واتساب' : t('whatsapp_number')} value={whatsapp} onChange={e => setWhatsapp(e.target.value)} type="tel" style={{ textAlign: isRTL ? 'right' : 'left' }} />
            </div>
          </div>
        </Section>

        {/* ── OTP VERIFICATION ──────────────────────────────── */}
        <Section title={isRTL ? 'التحقق من الهوية' : t('otp_verification')}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 12 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12,
              background: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347"/>
              </svg>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {isRTL ? 'سيتم إرسال رمز التحقق إلى رقم واتساب الخاص بك.' : t('otp_sent')}
              </p>
            </div>
          </div>

          {/* OTP Input boxes */}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 12 }}>
            {otpValue.map((v, i) => (
              <input
                key={i}
                ref={el => otpRefs.current[i] = el}
                value={v}
                onChange={e => handleOTPInput(i, e.target.value)}
                onKeyDown={e => handleOTPKeyDown(i, e)}
                maxLength={1}
                style={{
                  width: 50, height: 56, textAlign: 'center',
                  fontSize: 22, fontWeight: 800,
                  background: 'var(--bg-input)',
                  border: v ? '2px solid var(--accent-primary)' : '1.5px solid var(--border-color)',
                  borderRadius: 14, outline: 'none', fontFamily: 'inherit',
                  color: 'var(--text-primary)',
                }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            {otpEnabled && !otpVerified && (
              <>
                <button
                  className="btn btn-secondary"
                  onClick={handleSendOTP}
                  disabled={otpCooldown > 0 || otpLoading}
                  style={{ flex: 1 }}
                >
                  {otpCooldown > 0
                    ? `${isRTL ? 'إعادة الإرسال' : t('otp_resend')} ${Math.floor(otpCooldown/60)}:${String(otpCooldown%60).padStart(2,'0')}`
                    : (isRTL ? 'إرسال الرمز' : 'Send Code')}
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleVerifyOTP}
                  disabled={otpValue.join('').length < 5 || otpLoading}
                  style={{ flex: 1 }}
                >
                  {otpLoading ? '...' : (isRTL ? 'تحقق' : t('otp_verify'))}
                </button>
              </>
            )}
            {otpEnabled && otpVerified && (
              <div style={{
                flex: 1, background: 'var(--accent-primary-light)', borderRadius: 12,
                padding: '12px', textAlign: 'center', color: 'var(--accent-primary)', fontWeight: 700,
              }}>
                ✓ {isRTL ? 'تم التحقق بنجاح' : 'Verified'}
              </div>
            )}
          </div>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
            {isRTL ? t('otp_no_share') : t('otp_no_share')}
          </p>
        </Section>

        {/* ── CONFIRM ORDER ──────────────────────────────────── */}
        <div style={{ background: 'var(--bg-card)', borderRadius: 16, padding: 16, marginBottom: 24, boxShadow: 'var(--shadow-sm)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{isRTL ? 'الوقت المتوقع' : t('estimated_delivery')}</p>
            <p style={{ fontSize: 13, fontWeight: 700 }}>
              {isRTL ? `للتوصيل: ${restaurant?.defaultDeliveryTime || '45-60'} دقيقة` : `${restaurant?.defaultDeliveryTime || '45-60'} ${t('minutes')}`}
            </p>
          </div>
          <div style={{ flex: 1 }} />
          <p style={{ fontSize: 20, fontWeight: 900 }}>{currency} {total.toFixed(2)}</p>
        </div>

        <motion.button
          whileTap={{ scale: 0.97 }}
          className="btn btn-secondary btn-full btn-lg"
          onClick={handleSubmit}
          disabled={submitting || (otpEnabled && !otpVerified)}
          style={{ marginBottom: 24, fontSize: 17 }}
        >
          {submitting ? (isRTL ? 'جاري الإرسال...' : 'Placing order...') : (isRTL ? 'تأكيد الطلب' : t('confirm_order'))}
        </motion.button>
      </div>
    </div>
  );
}

// ── Invoice generator ─────────────────────────────────────────
function generateInvoice(order, orderNumber, isRTL) {
  const currency = 'ج.م';

  // ── OTP مفعّل/معطّل من إعدادات الأدمن ─────────────────────
  const items = order.items.map(i =>
    `• ${i.nameAr || i.name} × ${i.quantity} = ${currency}${(i.totalPrice || i.price * i.quantity).toFixed(2)}`
  ).join('\n');

  return isRTL
    ? `🧾 *فاتورة طلبك*\nرقم الطلب: #${orderNumber}\n\n${items}\n\nالمجموع: ${currency}${order.subtotal.toFixed(2)}\nالتوصيل: ${currency}${order.deliveryFee.toFixed(2)}\n*الإجمالي: ${currency}${order.total.toFixed(2)}*\n\nطريقة الدفع: ${order.paymentMethod === 'cash' ? 'نقداً' : 'أونلاين'}\nالعنوان: ${order.deliveryAddress.city}, ${order.deliveryAddress.area}, ${order.deliveryAddress.building}\n\nشكراً لطلبك! 🙏`
    : `🧾 *Your Order Invoice*\nOrder #${orderNumber}\n\n${items}\n\nSubtotal: ${currency}${order.subtotal.toFixed(2)}\nDelivery: ${currency}${order.deliveryFee.toFixed(2)}\n*Total: ${currency}${order.total.toFixed(2)}*\n\nPayment: ${order.paymentMethod}\nAddress: ${order.deliveryAddress.building}, ${order.deliveryAddress.area}, ${order.deliveryAddress.city}\n\nThank you! 🙏`;
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <p className="section-title">{title}</p>
      <div style={{ background: 'var(--bg-card)', borderRadius: 16, padding: 14, boxShadow: 'var(--shadow-sm)' }}>
        {children}
      </div>
    </div>
  );
}

function Row({ label, value, bold }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: bold ? 700 : 400 }}>{label}</span>
      <span style={{ fontSize: bold ? 16 : 13, fontWeight: bold ? 800 : 600 }}>{value}</span>
    </div>
  );
}

function PayBtn({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} style={{
      flex: 1, padding: '12px 8px', borderRadius: 14, border: 'none', cursor: 'pointer',
      background: active ? 'var(--accent-primary-light)' : 'var(--bg-input)',
      border: active ? '2px solid var(--accent-primary)' : '1.5px solid transparent',
      display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'inherit',
    }}>
      <span style={{ fontSize: 18 }}>{icon}</span>
      <span style={{ fontSize: 12, fontWeight: 700, color: active ? 'var(--accent-primary)' : 'var(--text-secondary)', textAlign: 'start' }}>
        {label}
      </span>
    </button>
  );
}
