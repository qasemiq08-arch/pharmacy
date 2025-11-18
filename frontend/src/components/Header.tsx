import React, { useContext, useEffect, useState, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import cartService from '../services/cartService';

const Header: React.FC = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('theme');
    return (saved === 'dark' || saved === 'light') ? (saved as 'light' | 'dark') : 'light';
  });
  const [cartCount, setCartCount] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [panelOpen, setPanelOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const sidePanelBodyRef = useRef<HTMLDivElement>(null);
  const sidePanelRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(true);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    document.body.classList.toggle('panel-open', panelOpen);
    return () => {
      document.body.classList.remove('panel-open');
    };
  }, [panelOpen]);

  useEffect(() => {
    // Load active cart count for badge
    const loadCart = async () => {
      try {
        const active = await cartService.getActiveCart();
        const count = (active as any).itemCount ?? (active.CartItems?.length ?? 0);
        setCartCount(count);
      } catch (err) {
        setCartCount(0);
      }
    };
    loadCart();
    const onCartUpdate = (e: any) => {
      const next = Number(e?.detail ?? 0);
      if (!Number.isNaN(next)) setCartCount(next);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'cart_count') {
        const next = Number(e.newValue ?? '0');
        if (!Number.isNaN(next)) setCartCount(next);
      }
    };
    window.addEventListener('cart:update', onCartUpdate as EventListener);
    window.addEventListener('storage', onStorage);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);

    const onClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('click', onClickOutside);

    const panelBody = sidePanelBodyRef.current;
    const handleScroll = () => {
      if (panelBody) {
        const { scrollTop, scrollHeight, clientHeight } = panelBody;
        setShowScrollTop(scrollTop > 100);
        setShowScrollBottom(scrollTop < scrollHeight - clientHeight - 100);
      }
    };

    if (panelBody) {
      panelBody.addEventListener('scroll', handleScroll);
    }

    const onDocClick = (e: MouseEvent) => {
      if (panelOpen && sidePanelRef.current && !sidePanelRef.current.contains(e.target as Node)) {
        setPanelOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);

    return () => {
      window.removeEventListener('cart:update', onCartUpdate as EventListener);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('keydown', onKeyDown);
      if (panelBody) {
        panelBody.removeEventListener('scroll', handleScroll);
      }
      document.removeEventListener('click', onClickOutside);
      document.removeEventListener('click', onDocClick);
    };
  }, [panelOpen]);

  const scrollToTop = () => {
    sidePanelBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToBottom = () => {
    sidePanelBodyRef.current?.scrollTo({ top: sidePanelBodyRef.current.scrollHeight, behavior: 'smooth' });
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const ThemeSwitcher = () => (
    <button className="btn theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
      {theme === 'light' ? (
        <i className="fa-regular fa-moon"></i>
      ) : (
        <i className="fa-regular fa-sun"></i>
      )}
    </button>
  );

  const toggleSidePanel = () => {
    setPanelOpen(!panelOpen);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-left"></div>

        <div className="header-middle">
          <form onSubmit={(e) => { e.preventDefault(); navigate(`/drugs?q=${encodeURIComponent(searchQuery)}`); }} className="search-form">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی دارو..."
              className="search-input"
            />
            <button className="btn btn-outline search-button" type="submit">
              جستجو
            </button>
          </form>
        </div>

        {/* ناوبری افقی از هدر حذف شد؛ از منوی کناری استفاده کنید */}

        <div className="header-right">
          <Link to="/" className="header-brand brand-fixed" aria-label="لوگو">
            <span className="brand-icon"><i className="fa-solid fa-prescription-bottle"></i></span>
            <span className="brand-title">سامانه مدیریت داروخانه</span>
          </Link>
          {user ? (
            <div className="user-menu">
              <div className="user-actions">
                <button className="btn theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
                  {theme === 'light' ? (
                    <i className="fa-regular fa-moon"></i>
                  ) : (
                    <i className="fa-regular fa-sun"></i>
                  )}
                </button>
                <div className="profile-wrapper" ref={profileRef}>
                  <button className="btn profile-button" onClick={() => setProfileOpen(!profileOpen)} aria-label="پروفایل">
                    <span className="profile-avatar">
                      { (user as any)?.avatarUrl ? (
                        <img src={(user as any).avatarUrl} className="avatar-img" alt="avatar" />
                      ) : (
                        <span className="avatar-initials">{(user.name || '').split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase()}</span>
                      ) }
                    </span>
                    <span className="profile-name">{user.name}</span>
                    <span className="role-chip">{getRoleDisplayName(user.role)}</span>
                    <i className="fa-solid fa-chevron-down"></i>
                  </button>
                  {profileOpen && (
                    <div className="profile-dropdown">
                      <Link to="/profile" className="dropdown-item" onClick={() => setProfileOpen(false)}>
                        <i className="fa-solid fa-id-badge"></i>
                        پروفایل
                      </Link>
                      <button className="dropdown-item" onClick={handleLogout}>
                        <i className="fa-solid fa-right-from-bracket"></i>
                        خروج
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="auth-links">
              <button className="btn theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
                {theme === 'light' ? (
                  <i className="fa-regular fa-moon"></i>
                ) : (
                  <i className="fa-regular fa-sun"></i>
                )}
              </button>
              <form onSubmit={(e) => { e.preventDefault(); navigate(`/drugs?q=${encodeURIComponent(searchQuery)}`); }} className="search-form">
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجوی دارو..."
                  className="search-input"
                />
                <button className="btn btn-outline search-button" type="submit">
                  جستجو
                </button>
              </form>
              <Link to="/login" className="btn btn-primary">
                ورود
              </Link>
              <Link to="/register" className="btn btn-outline">
                ثبت‌نام
              </Link>
            </div>
          )}
        </div>

        {/* Side Panel Menu (mobile-style) */}
        {panelOpen && <div className="overlay" onClick={() => setPanelOpen(false)} />}
        <aside ref={sidePanelRef} className={`side-panel ${panelOpen ? 'open' : ''}`} aria-hidden={!panelOpen}>
          <div className="side-panel-body" ref={sidePanelBodyRef}>
            {user && (
              <>
                <div className="side-panel-section">
                  <div className="side-panel-label">نمای کلی</div>
                  <nav className="side-menu">
                    <NavLink to="/dashboard" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-gauge-high"></i>
                      <span>داشبورد</span>
                    </NavLink>
                  </nav>
                </div>

                <div className="side-panel-section">
                  <div className="side-panel-label">خرید و تامین</div>
                  <nav className="side-menu">
                    <NavLink to="/supplier-orders" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-truck"></i>
                      <span>سفارش تامین‌کننده</span>
                    </NavLink>
                  </nav>
                </div>

                <div className="side-panel-section">
                  <div className="side-panel-label">انبار و دریافت</div>
                  <nav className="side-menu">
                    {user?.role === 'admin' && (
                      <NavLink to="/inventory" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                        <i className="fa-solid fa-box-open"></i>
                        <span>موجودی</span>
                      </NavLink>
                    )}
                    {user?.role === 'admin' && (
                      <NavLink to="/reorder" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                        <i className="fa-solid fa-cart-arrow-down"></i>
                        <span>سفارش مجدد</span>
                      </NavLink>
                    )}
                  </nav>
                </div>

                <div className="side-panel-section">
                  <div className="side-panel-label">فروش و صندوق</div>
                  <nav className="side-menu">
                    <NavLink to="/sales" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-receipt"></i>
                      <span>ثبت فروش</span>
                    </NavLink>
                  </nav>
                </div>

                <div className="side-panel-section">
                  <div className="side-panel-label">مرجوعی و خدمات</div>
                  <nav className="side-menu">
                    <NavLink to="/returns" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-rotate-left"></i>
                      <span>ثبت مرجوعی</span>
                    </NavLink>
                  </nav>
                </div>

                <div className="side-panel-section">
                  <div className="side-panel-label">مشتریان</div>
                  <nav className="side-menu">
                    <NavLink to="/customers" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-users"></i>
                      <span>مدیریت مشتریان</span>
                    </NavLink>
                  </nav>
                </div>

                <div className="side-panel-section">
                  <div className="side-panel-label">فروشگاه آنلاین</div>
                  <nav className="side-menu">
                    <NavLink to="/online-pharmacy" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-store"></i>
                      <span>داروخانه آنلاین</span>
                      {cartCount > 0 && (
                        <span className="badge" style={{ marginInlineStart: 6 }}>{cartCount}</span>
                      )}
                    </NavLink>
                  </nav>
                </div>

                {user?.role === 'admin' && (
                  <div className="side-panel-section">
                    <div className="side-panel-label">مالی و گزارش</div>
                    <nav className="side-menu">
                      <NavLink to="/sales" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                        <i className="fa-solid fa-chart-line"></i>
                        <span>گزارش فروش</span>
                      </NavLink>
                    </nav>
                  </div>
                )}

                <div className="side-panel-section">
                  <div className="side-panel-label">کاتالوگ و مرجع</div>
                  <nav className="side-menu">
                    <NavLink to="/products" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-boxes-stacked"></i>
                      <span>فهرست محصولات</span>
                    </NavLink>
                    
                    <NavLink to="/drug-information" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-book"></i>
                      <span>بانک اطلاعات دارو</span>
                    </NavLink>
                    <NavLink to="/iran-drugs" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-table"></i>
                      <span>جدول IranDrugs</span>
                    </NavLink>
                    <NavLink to="/drugs" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                      <i className="fa-solid fa-pills"></i>
                      <span>لیست داروها</span>
                    </NavLink>
                  </nav>
                </div>

                {user?.role === 'admin' && (
                  <div className="side-panel-section">
                    <div className="side-panel-label">مدیریت سامانه</div>
                    <nav className="side-menu">
                      <NavLink to="/user-management" onClick={() => setPanelOpen(false)} className={({ isActive }) => isActive ? 'active' : ''}>
                        <i className="fa-solid fa-user-gear"></i>
                        <span>کاربران و نقش‌ها</span>
                      </NavLink>
                    </nav>
                  </div>
                )}
              </>
            )}
          </div>
          <div className="side-panel-footer">
            {showScrollTop && (
              <button className="btn btn-icon scroll-button" onClick={scrollToTop} aria-label="برو به بالا">
                <i className="fa-solid fa-arrow-up"></i>
              </button>
            )}
            {showScrollBottom && (
              <button className="btn btn-icon scroll-button" onClick={scrollToBottom} aria-label="برو به پایین">
                <i className="fa-solid fa-arrow-down"></i>
              </button>
            )}
          </div>
        </aside>
        {!panelOpen && (
          <aside className="mini-sidebar" aria-hidden={panelOpen}>
            <nav className="mini-menu">
              <button className="mini-item" onClick={(e) => { e.stopPropagation(); setPanelOpen(true); }} aria-label="باز کردن منو">
                <i className="fa-solid fa-bars"></i>
              </button>
              <Link to="/dashboard" className="mini-item" aria-label="داشبورد">
                <i className="fa-solid fa-gauge-high"></i>
              </Link>
              <Link to="/products" className="mini-item" aria-label="محصولات">
                <i className="fa-solid fa-boxes-stacked"></i>
              </Link>
              <Link to="/sales" className="mini-item" aria-label="فروش">
                <i className="fa-solid fa-receipt"></i>
              </Link>
              <Link to="/returns" className="mini-item" aria-label="مرجوعی">
                <i className="fa-solid fa-rotate-left"></i>
              </Link>
              <Link to="/online-pharmacy" className="mini-item" aria-label="داروخانه آنلاین">
                <i className="fa-solid fa-store"></i>
              </Link>
            </nav>
          </aside>
        )}
      </div>
    </header>
  );
};

const getRoleDisplayName = (role: string): string => {
  const roleNames: { [key: string]: string } = {
    'admin': 'مدیر',
    'user': 'کاربر'
  };
  return roleNames[role] || role;
};

export default Header;

