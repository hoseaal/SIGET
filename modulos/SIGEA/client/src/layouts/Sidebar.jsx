import { Fragment, useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { visibleNavSections } from '../utils/permissions.js'

const logoContraloria = `${import.meta.env.BASE_URL}assets/img/logo-contraloria-home2.png`

function isItemActive (item, pathname) {
  if (item.children) return item.children.some((child) => isItemActive(child, pathname))
  if (!item.to) return false
  return item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`)
}

function MenuItem ({ item, onNavigate }) {
  const pathname = useLocation().pathname
  const active = isItemActive(item, pathname)
  const [open, setOpen] = useState(active)

  useEffect(() => {
    if (active) setOpen(true)
  }, [active])

  if (item.children) {
    return (
      <li className={`menu-item ${active ? 'active' : ''} ${open ? 'open' : ''}`}>
        <a
          href="#"
          className="menu-link menu-toggle"
          aria-expanded={open}
          onClick={(event) => {
            event.preventDefault()
            setOpen((current) => !current)
          }}
        >
          <i className={`menu-icon tf-icons ${item.icon}`}></i>
          <div>{item.label}</div>
        </a>
        <ul className="menu-sub">
          {item.children.map((child) => (
            <MenuItem key={child.to || child.label} item={child} onNavigate={onNavigate} />
          ))}
        </ul>
      </li>
    )
  }

  return (
    <li className={`menu-item ${active ? 'active' : ''}`}>
      <NavLink to={item.to} end={item.end} className="menu-link" onClick={onNavigate}>
        {item.icon && <i className={`menu-icon tf-icons ${item.icon}`}></i>}
        <div>{item.label}</div>
      </NavLink>
    </li>
  )
}

export default function Sidebar ({ onClose }) {
  const { user } = useAuth()
  const sections = visibleNavSections(user?.rol)

  return (
    <aside id="layout-menu" className="layout-menu menu-vertical menu bg-menu-theme">
      <div className="app-brand demo">
        <Link to="/" className="app-brand-link">
          <img
            src={logoContraloria}
            alt="Contraloría del Estado Táchira"
            style={{ width: 20, height: 'auto' }}
          />
          <span className="app-brand-text demo menu-text fw-bold ms-2">SIGEA</span>
        </Link>
        <a
          href="#"
          className="layout-menu-toggle menu-link text-large ms-auto d-block d-xl-none"
          onClick={(event) => { event.preventDefault(); onClose?.() }}
          aria-label="Cerrar menú"
        >
          <i className="bx bx-chevron-left bx-sm align-middle"></i>
        </a>
      </div>

      <div className="menu-inner-shadow"></div>

      <ul className="menu-inner py-1">
        {sections.map((section) => (
          <Fragment key={section.header || 'main'}>
            {section.header && (
              <li className="menu-header small text-uppercase">
                <span className="menu-header-text">{section.header}</span>
              </li>
            )}
            {section.items.map((item) => (
              <MenuItem key={item.to || item.label} item={item} onNavigate={onClose} />
            ))}
          </Fragment>
        ))}
      </ul>
    </aside>
  )
}
