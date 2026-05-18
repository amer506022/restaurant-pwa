// src/components/common/BottomNav.jsx
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCartStore } from '../../store/useStore';

const HomeIcon = () => (
  <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
    <path d="M3 12L12 3l9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M5 10v9a1 1 0 001 1h4v-5h4v5h4a1 1 0 001-1v-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const MenuIcon = () => (
  <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
    <rect x="3" y="5" width="18" height="2" rx="1" fill="currentColor"/>
    <rect x="3" y="11" width="18" height="2" rx="1" fill="currentColor"/>
    <rect x="3" y="17" width="12" height="2" rx="1" fill="currentColor"/>
  </svg>
);
const CartIcon = () => (
  <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M3 6h18M16 10a4 4 0 01-8 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);
const AccountIcon = () => (
  <svg width="22" height="22" fill="none" viewBox="0 0 24 24">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="12" cy="7" r="4" stroke="currentColor" strokeWidth="2"/>
  </svg>
);

export default function BottomNav() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const cartCount = useCartStore(s => s.getCount());

  const tabs = [
    { path: '/', icon: <HomeIcon />, label: t('home') },
    { path: '/menu', icon: <MenuIcon />, label: t('categories') },
    { path: '/cart', icon: <CartIcon />, label: t('cart'), badge: cartCount },
    { path: '/account', icon: <AccountIcon />, label: t('account') },
  ];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <style>{`
        .bottom-nav {
          position: fixed;
          bottom: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 100%;
          max-width: 480px;
          height: var(--nav-height);
          background: var(--bg-secondary);
          border-top: 1px solid var(--border-color);
          display: flex;
          align-items: center;
          justify-content: space-around;
          z-index: 100;
          padding: 0 8px;
          padding-bottom: env(safe-area-inset-bottom);
        }
        .nav-tab {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 8px 16px;
          border: none;
          background: none;
          cursor: pointer;
          color: var(--text-muted);
          font-family: inherit;
          font-size: 11px;
          font-weight: 500;
          transition: all var(--transition-fast);
          position: relative;
          border-radius: var(--border-radius-md);
          min-width: 60px;
        }
        .nav-tab.active {
          color: var(--accent-primary);
        }
        .nav-tab:active { transform: scale(0.9); }
        .nav-badge {
          position: absolute;
          top: 4px;
          right: 12px;
          background: var(--accent-danger);
          color: white;
          font-size: 10px;
          font-weight: 700;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid var(--bg-secondary);
        }
        .nav-indicator {
          position: absolute;
          bottom: -4px;
          left: 50%;
          transform: translateX(-50%);
          width: 4px;
          height: 4px;
          background: var(--accent-primary);
          border-radius: 50%;
        }
      `}</style>
      <nav className="bottom-nav">
        {tabs.map(tab => (
          <button
            key={tab.path}
            className={`nav-tab ${isActive(tab.path) ? 'active' : ''}`}
            onClick={() => navigate(tab.path)}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge > 0 && <span className="nav-badge">{tab.badge > 99 ? '99+' : tab.badge}</span>}
            {isActive(tab.path) && <span className="nav-indicator" />}
          </button>
        ))}
      </nav>
    </>
  );
}
