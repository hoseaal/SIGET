import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Dropdown } from 'react-bootstrap'
import { toast } from 'react-toastify'
import { useAuth } from '../context/AuthContext.jsx'
import { ROLE_LABELS, visibleNavItems } from '../utils/permissions.js'

const logoContraloria = '/assets/img/logo-contraloria-home2.png'

function getGreeting () {
  const hour = new Date().getHours()
  if (hour < 12) return 'Buenos días'
  if (hour < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

function MenuItem ({ item }) {
  const location = useLocation()
  const isActive = item.end
    ? location.pathname === item.to
    : location.pathname.startsWith(item.to)

  return (
    <li className={`menu-item ${isActive ? 'active' : ''}`}>
      <NavLink to={item.to} end={item.end} className="menu-link">
        <i className={`menu-icon tf-icons ${item.icon}`}></i>
        <div>{item.label}</div>
      </NavLink>
    </li>
  )
}

export default function DashboardLayout () {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const items = visibleNavItems(user?.rol)

  const handleLogout = () => {
    logout()
    toast.info('Sesión finalizada correctamente')
    navigate('/login', { replace: true })
  }

  return (
    <div className={`layout-wrapper layout-content-navbar ${menuOpen ? 'menu-open' : ''}`}>
      <div className="layout-container">
        <aside id="layout-menu" className="layout-menu menu-vertical menu bg-menu-theme">
          <div className="app-brand demo">
            <Link to="/" className="app-brand-link">
              <img
                src={logoContraloria}
                alt="Contraloría del Estado Táchira"
                style={{ width: 26, height: 'auto' }}
              />
              <span className="app-brand-text demo menu-text fw-bold ms-2">SIGEA</span>
            </Link>
            <a
              href="#"
              className="layout-menu-toggle menu-link text-large ms-auto d-block d-xl-none"
              onClick={(event) => { event.preventDefault(); setMenuOpen(false) }}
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
              <MenuItem key={item.to} item={item} />
            ))}
          </ul>
        </aside>

        <div className="layout-page">
          <nav
            className="layout-navbar container-xxl navbar navbar-expand-xl navbar-detached align-items-center bg-navbar-theme"
            id="layout-navbar"
          >
            <div className="layout-menu-toggle navbar-nav align-items-xl-center me-3 me-xl-0 d-xl-none">
              <a
                className="nav-item nav-link px-0 me-xl-4"
                href="#"
                onClick={(event) => { event.preventDefault(); setMenuOpen(true) }}
                aria-label="Abrir menú"
              >
                <i className="bx bx-menu bx-sm"></i>
              </a>
            </div>

            <div className="navbar-nav-right d-flex align-items-center" id="navbar-collapse">
              <div className="navbar-nav align-items-center">
                <div className="nav-item d-flex align-items-center">
                  <span className="text-muted" style={{ fontSize: '0.9rem' }}>
                    {getGreeting()}, <strong className="text-body">{user?.name}</strong>
                  </span>
                </div>
              </div>

              <ul className="navbar-nav flex-row align-items-center ms-auto">
                <li className="nav-item navbar-dropdown dropdown-user dropdown">
                  <Dropdown align="end">
                    <Dropdown.Toggle
                      as="a"
                      className="nav-link dropdown-toggle hide-arrow"
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="avatar avatar-online">
                        <span className="avatar-initial rounded-circle bg-label-primary">
                          {user?.name?.charAt(0)?.toUpperCase() || 'S'}
                        </span>
                      </div>
                    </Dropdown.Toggle>

                    <Dropdown.Menu>
                      <Dropdown.ItemText>
                        <div className="d-flex">
                          <div className="flex-grow-1">
                            <span className="fw-medium d-block">{user?.name}</span>
                            <small className="text-muted">
                              {ROLE_LABELS[user?.rol] || user?.rol}
                            </small>
                          </div>
                        </div>
                      </Dropdown.ItemText>

                      <Dropdown.Divider />

                      <Dropdown.Item onClick={handleLogout}>
                        <i className="bx bx-power-off me-2"></i>
                        <span className="align-middle">Cerrar sesión</span>
                      </Dropdown.Item>
                    </Dropdown.Menu>
                  </Dropdown>
                </li>
              </ul>
            </div>
          </nav>

          <div className="content-wrapper">
            <div className="container-xxl flex-grow-1 container-p-y">
              <Outlet />
            </div>

            <footer className="content-footer footer bg-footer-theme">
              <div className="container-xxl d-flex flex-wrap justify-content-between py-2 flex-md-row flex-column">
                <div className="mb-2 mb-md-0">
                  © {new Date().getFullYear()}, Contraloría del Estado Táchira
                </div>
                <div className="text-muted small">Dirección de Auditoría</div>
              </div>
            </footer>
          </div>
        </div>

        <div
          className="layout-overlay layout-menu-toggle"
          onClick={() => setMenuOpen(false)}
        ></div>
      </div>
    </div>
  )
}
