import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { visibleNavItems } from '../utils/permissions.js'

const logoContraloria = `${import.meta.env.BASE_URL}assets/img/logo-contraloria-home2.png`

function MenuItem ({ item, onNavigate }) {
  const location = useLocation()
  const isActive = item.end
    ? location.pathname === item.to
    : location.pathname.startsWith(item.to)

  return (
    <li className={`menu-item ${isActive ? 'active' : ''}`}>
      <NavLink to={item.to} end={item.end} className="menu-link" onClick={onNavigate}>
        <i className={`menu-icon tf-icons ${item.icon}`}></i>
        <div>{item.label}</div>
      </NavLink>
    </li>
  )
}

export default function Sidebar ({ onClose }) {
  const { user } = useAuth()
  const items = visibleNavItems(user?.rol)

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
        <li className="menu-header small text-uppercase">
          <span className="menu-header-text">Operación</span>
        </li>
        {items.map((item) => (
          <MenuItem key={item.to} item={item} onNavigate={onClose} />
        ))}
      </ul>
    </aside>
  )
}
