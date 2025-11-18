import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const Navbar = () => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('theme');
    return (saved === 'dark' || saved === 'light') ? (saved as 'light' | 'dark') : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <span className="brand-icon"><i className="fa-solid fa-prescription-bottle"></i></span>
        <h1>سامانه مدیریت داروخانه</h1>
      </div>
      <ul className="nav-links">
        <li><Link to="/dashboard">داشبورد</Link></li>
        <li><Link to="/products">محصولات</Link></li>
        <li><Link to="/sales">فروش</Link></li>
        <li><Link to="/returns">مرجوعی</Link></li>
        <li><Link to="/returns/history">سوابق مرجوعی</Link></li>
        <li><Link to="/customers">مشتریان</Link></li>
        <li><Link to="/inventory">موجودی</Link></li>
        <li><Link to="/drugs">بانک اطلاعات داروها</Link></li>
        <li><Link to="/online-pharmacy">داروخانه آنلاین</Link></li>
        <li><Link to="/user-management">کاربران</Link></li>
      </ul>
      <button className="btn theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
        {theme === 'light' ? (
          <i className="fa-regular fa-moon"></i>
        ) : (
          <i className="fa-regular fa-sun"></i>
        )}
      </button>
    </nav>
  );
};

export default Navbar;
