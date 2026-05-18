import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useCustomerStore, useAppStore } from '../store/useStore';
import toast from 'react-hot-toast';

export default function AccountPage() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const customer = useCustomerStore();
  const { theme, setTheme, language, setLanguage } = useAppStore();

  const [editMode, setEditMode] = useState(false);
  const [name, setName] = useState(customer.name || '');
  const [phone, setPhone] = useState(customer.phone || '');
  const [whatsapp, setWhatsapp] = useState(customer.whatsapp || '');

  const handleSave = () => {
    customer.setCustomer({ name, phone, whatsapp });
    toast.success(isRTL ? 'تم حفظ البيانات ✓' : 'Saved successfully ✓');
    setEditMode(false);
  };

  const handleClearData = () => {
    customer.reset();
    setName(''); setPhone(''); setWhatsapp('');
    toast.success(isRTL ? 'تم مسح البيانات' : 'Data cleared');
  };

  const themeOptions = [
    { value: 'light', label: isRTL ? 'فاتح' : 'Light', icon: '☀️' },
    { value: 'dark', label: isRTL ? 'داكن' : 'Dark', icon: '🌙' },
    { value: 'system', label: isRTL ? 'تلقائي' : 'System', icon: '⚙️' },
  ];

  return (
    <div className="page-container" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div style={{ padding: '20px 16px 8px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 900 }}>
          {isRTL ? 'حسابي' : 'My Account'}
        </h1>
      </div>

      <div style={{ padding: '8px 16px' }}>

        {/* Profile Card */}
        <div style={{
          background: 'var(--bg-card)', borderRadius: 20,
          padding: 20, marginBottom: 16,
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: 'var(--accent-primary-light)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 24,
              }}>
                👤
              </div>
              <div>
                <p style={{ fontWeight: 800, fontSize: 16 }}>
                  {customer.name || (isRTL ? 'ضيف' : 'Guest')}
                </p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {customer.phone || (isRTL ? 'لا يوجد رقم' : 'No phone')}
                </p>
              </div>
            </div>
            <button
              onClick={() => setEditMode(!editMode)}
              style={{
                border: 'none', background: 'var(--bg-input)',
                borderRadius: 10, padding: '8px 14px',
                cursor: 'pointer', fontSize: 13, fontWeight: 600,
                fontFamily: 'inherit', color: 'var(--text-primary)',
              }}
            >
              {editMode ? (isRTL ? 'إلغاء' : 'Cancel') : (isRTL ? 'تعديل' : 'Edit')}
            </button>
          </div>

          {editMode && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              <input
                className="input"
                placeholder={isRTL ? 'الاسم' : 'Name'}
                value={name}
                onChange={e => setName(e.target.value)}
                style={{ textAlign: isRTL ? 'right' : 'left' }}
              />
              <input
                className="input"
                placeholder={isRTL ? 'رقم الهاتف' : 'Phone'}
                value={phone}
                onChange={e => setPhone(e.target.value)}
                type="tel"
                style={{ textAlign: isRTL ? 'right' : 'left' }}
              />
              <input
                className="input"
                placeholder={isRTL ? 'رقم واتساب' : 'WhatsApp'}
                value={whatsapp}
                onChange={e => setWhatsapp(e.target.value)}
                type="tel"
                style={{ textAlign: isRTL ? 'right' : 'left' }}
              />
              <button className="btn btn-primary btn-full" onClick={handleSave}>
                {isRTL ? 'حفظ التغييرات' : 'Save Changes'}
              </button>
            </motion.div>
          )}
        </div>

        {/* Saved Addresses */}
        {customer.addresses.length > 0 && (
          <div style={{
            background: 'var(--bg-card)', borderRadius: 20,
            padding: 20, marginBottom: 16,
            boxShadow: 'var(--shadow-sm)',
            border: '1px solid var(--border-color)',
          }}>
            <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>
              {isRTL ? '📍 عناوين محفوظة' : '📍 Saved Addresses'}
            </p>
            {customer.addresses.map((addr, i) => {
              const icons = { home: '🏠', work: '🏢', custom: '📍' };
              const labels = { home: isRTL ? 'المنزل' : 'Home', work: isRTL ? 'العمل' : 'Work', custom: isRTL ? 'مخصص' : 'Custom' };
              return (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 12px', borderRadius: 12,
                  background: customer.activeAddressIndex === i ? 'var(--accent-primary-light)' : 'var(--bg-input)',
                  marginBottom: 8, cursor: 'pointer',
                  border: customer.activeAddressIndex === i ? '1.5px solid var(--accent-primary)' : '1.5px solid transparent',
                }}
                  onClick={() => customer.setActiveAddress(i)}
                >
                  <span style={{ fontSize: 20 }}>{icons[addr.type] || '📍'}</span>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 13, fontWeight: 700 }}>{labels[addr.type] || addr.type}</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {[addr.city, addr.area, addr.building].filter(Boolean).join('، ')}
                    </p>
                  </div>
                  {customer.activeAddressIndex === i && (
                    <span style={{ color: 'var(--accent-primary)', fontSize: 16, fontWeight: 700 }}>✓</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Theme */}
        <div style={{
          background: 'var(--bg-card)', borderRadius: 20,
          padding: 20, marginBottom: 16,
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)',
        }}>
          <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>
            {isRTL ? '🎨 المظهر' : '🎨 Theme'}
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            {themeOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setTheme(opt.value)}
                style={{
                  flex: 1, padding: '10px 8px', borderRadius: 14,
                  border: theme === opt.value ? '2px solid var(--accent-primary)' : '1.5px solid var(--border-color)',
                  background: theme === opt.value ? 'var(--accent-primary-light)' : 'var(--bg-input)',
                  cursor: 'pointer', fontFamily: 'inherit',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                }}
              >
                <span style={{ fontSize: 20 }}>{opt.icon}</span>
                <span style={{
                  fontSize: 11, fontWeight: 700,
                  color: theme === opt.value ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}>
                  {opt.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Language */}
        <div style={{
          background: 'var(--bg-card)', borderRadius: 20,
          padding: 20, marginBottom: 16,
          boxShadow: 'var(--shadow-sm)',
          border: '1px solid var(--border-color)',
        }}>
          <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>
            {isRTL ? '🌐 اللغة' : '🌐 Language'}
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { value: 'ar', label: 'العربية', flag: '🇸🇦' },
              { value: 'en', label: 'English', flag: '🇺🇸' },
            ].map(lang => (
              <button
                key={lang.value}
                onClick={() => {
                  setLanguage(lang.value);
                  i18n.changeLanguage(lang.value);
                  document.body.setAttribute('dir', lang.value === 'ar' ? 'rtl' : 'ltr');
                }}
                style={{
                  flex: 1, padding: '12px 8px', borderRadius: 14,
                  border: language === lang.value ? '2px solid var(--accent-primary)' : '1.5px solid var(--border-color)',
                  background: language === lang.value ? 'var(--accent-primary-light)' : 'var(--bg-input)',
                  cursor: 'pointer', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}
              >
                <span style={{ fontSize: 20 }}>{lang.flag}</span>
                <span style={{
                  fontSize: 13, fontWeight: 700,
                  color: language === lang.value ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}>
                  {lang.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Clear Data */}
        <button
          onClick={handleClearData}
          style={{
            width: '100%', padding: '14px', borderRadius: 16,
            border: '1.5px solid var(--accent-danger)',
            background: 'var(--accent-danger-light)',
            color: 'var(--accent-danger)', fontFamily: 'inherit',
            fontSize: 14, fontWeight: 700, cursor: 'pointer',
            marginBottom: 8,
          }}
        >
          {isRTL ? '🗑️ مسح بياناتي' : '🗑️ Clear My Data'}
        </button>

        {/* App version */}
        <p style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', paddingBottom: 8 }}>
          Restaurant PWA v1.0.0
        </p>
      </div>
    </div>
  );
}