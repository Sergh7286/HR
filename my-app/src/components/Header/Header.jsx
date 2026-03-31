import React, { useState, useEffect, useRef, useCallback } from "react";
import logo from "../Header/logo.svg";
import "../Header/Header.css";
import { IoEnterOutline, IoMenu, IoLogOutOutline } from "react-icons/io5";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

export const Header = ({ scrollToSection, sections, user, onLogout, onLoginClick }) => {
  const [isOpen, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const headerRef = useRef(null);
  const navRef = useRef(null);
  const buttonRef = useRef(null);
  const runnerRef = useRef(null);
  const menuRefs = useRef([]);

  const setRunnerToEl = useCallback((el) => {
    const runner = runnerRef.current;
    const header = headerRef.current;
    if (!runner || !header || !el) return;

    const elRect = el.getBoundingClientRect();
    const headerRect = header.getBoundingClientRect();

    runner.style.left = `${elRect.left - headerRect.left}px`;
    runner.style.width = `${elRect.width}px`;
    runner.style.opacity = "1";
  }, []);

  const setRunnerToActive = useCallback(() => {
    const activeEl = menuRefs.current.find((el) =>
      el?.classList.contains("active")
    );
    if (activeEl) {
      setRunnerToEl(activeEl);
    } else {
      if (runnerRef.current) runnerRef.current.style.opacity = "0";
    }
  }, [setRunnerToEl]);

  useEffect(() => {
    let startTouchX = 0;
    let startTouchY = 0;
    const onStart = (e) => {
      startTouchX = e.changedTouches[0].pageX;
      startTouchY = e.changedTouches[0].pageY;
    };
    const onEnd = (e) => {
      const endTouchX = e.changedTouches[0].pageX;
      const endTouchY = e.changedTouches[0].pageY;
      if (startTouchX < 100 && Math.abs(endTouchY - startTouchY) < 40 && endTouchX > startTouchX) setOpen(true);
      if (startTouchX < 240 && Math.abs(endTouchY - startTouchY) < 40 && endTouchX < startTouchX) setOpen(false);
    };
    document.addEventListener("touchstart", onStart);
    document.addEventListener("touchend", onEnd);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchend", onEnd);
    };
  }, []);

  useEffect(() => {
    setRunnerToActive();
  }, [location.pathname, isOpen, user, setRunnerToActive]);

  useEffect(() => {
    const onResize = () => setRunnerToActive();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [setRunnerToActive]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isOpen && navRef.current && !navRef.current.contains(event.target) &&
        buttonRef.current && !buttonRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const menuItems = [
    { to: "/", label: "Главная", section: sections?.aboutRef },
    { to: "/vacancies", label: "Вакансии", isPage: true },
  ];

  if (user) {
    menuItems.push({ to: "/dashboard", label: "Кабинет", isPage: true });
  }

  return (
    <header ref={headerRef} className="header">
      <img
        className="icons"
        width="55"
        src={logo}
        alt="logo"
        onClick={() => navigate('/')}
        style={{ cursor: 'pointer' }}
      />
      <span className="runner" ref={runnerRef} aria-hidden="true" />

      <nav ref={navRef} className={`header_nav ${isOpen ? "active" : ""}`}>
        <ul className="header_nav-list">
          {menuItems.map((item, index) => (
            <li className="header_nav-item" key={item.to}>
              <NavLink
                to={item.to}
                ref={(el) => (menuRefs.current[index] = el)}
                className={({ isActive }) =>
                  "header_menu" + (isActive ? " active" : "")
                }
                onClick={(e) => {
                  if (!item.isPage && location.pathname === "/" && item.section) {
                    e.preventDefault();
                    scrollToSection(item.section);
                  }
                  setOpen(false);
                }}
                onMouseEnter={(e) => setRunnerToEl(e.currentTarget)}
                onMouseLeave={() => setRunnerToActive()}
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="header_buttons">
        {user ? (
          <div className="user-profile-info">
            <span className="user-name">{user.name.split(' ')[0]}</span>
            <button className="button-common button-exit logout" onClick={onLogout} title="Выйти">
              <IoLogOutOutline />
            </button>
          </div>
        ) : (
          <button
            className="button-common button-exit"
            title="Войти"
            onClick={onLoginClick}
          >
            <IoEnterOutline />
          </button>
        )}

        <button
          ref={buttonRef}
          className="button-common button-menu"
          onClick={() => setOpen(!isOpen)}
        >
          <IoMenu />
        </button>
      </div>
    </header>
  );
};

export default Header;
