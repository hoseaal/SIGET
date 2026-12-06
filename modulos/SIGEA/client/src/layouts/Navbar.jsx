import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Dropdown, Image, Nav, Navbar as BSNavbar } from 'react-bootstrap'
import { toast } from 'react-toastify'
import { useAuth } from '../context/AuthContext.jsx'
import { useNotifications } from '../context/NotificationContext.jsx'
import { ROLE_LABELS } from '../utils/permissions.js'
import { getGreeting } from '../utils/greeting.js'
import { formatDate, formatDateTime } from '../utils/format.js'
import ChangePasswordModal from '../components/ChangePasswordModal.jsx'

const avatar = `${import.meta.env.BASE_URL}assets/img/avatars/1.jpg`

export default function Navbar ({ onToggle }) {
  const { user, logout } = useAuth()
  const { alerts, notifications, unread, loading, refresh, markRead, markAllRead } = useNotifications()
  const navigate = useNavigate()
  const [showPasswordModal, setShowPasswordModal] = useState(false)

  const handleLogout = () => {
    logout()
    toast.info('Sesión finalizada correctamente')
    navigate('/login', { replace: true })
  }

  const totalAlerts = unread + alerts.counts.total

  const handleNotificationClick = (notification) => {
    if (!notification.leidaAt) markRead(notification.id)
    navigate(`/expedientes/${notification.idAudit}`)
  }

  return (
    <>
      <BSNavbar
        expand="xl"
        className="layout-navbar container-xxl navbar-detached bg-navbar-theme"
      >
        <div className="layout-menu-toggle navbar-nav align-items-xl-center me-3 me-xl-0 d-xl-none">
          <a
            className="nav-item nav-link px-0 me-xl-4"
            href="#"
            onClick={(event) => { event.preventDefault(); onToggle?.() }}
            aria-label="Abrir menú"
          >
            <i className="bx bx-menu bx-sm"></i>
          </a>
        </div>

        <div className="navbar-nav-right d-flex align-items-center" id="navbar-collapse">
          <div className="navbar-nav align-items-center">
            <div className="nav-item d-flex align-items-center">
              <span className="text-muted" style={{ fontSize: '0.9rem' }}>
                {getGreeting(user?.name)}
              </span>
            </div>
          </div>

          <Nav className="flex-row align-items-center ms-auto">
            <Dropdown as={Nav.Item} className="navbar-dropdown dropdown-notifications me-3 d-flex align-items-center">
              <Dropdown.Toggle
                as={Nav.Link}
                className="dropdown-toggle hide-arrow d-flex align-items-center"
                style={{ position: 'relative' }}
                aria-label="Notificaciones"
              >
                <i className="bx bx-bell bx-sm"></i>
                {totalAlerts > 0 && (
                  <span
                    className="badge bg-danger rounded-pill badge-notifications"
                    style={{ position: 'absolute', top: 0, right: '-5px', fontSize: '0.65rem', padding: '0.25em 0.4em' }}
                  >
                    {totalAlerts}
                  </span>
                )}
              </Dropdown.Toggle>

              <Dropdown.Menu className="dropdown-menu-end py-0" style={{ width: 360, maxHeight: 440, overflowY: 'auto' }}>
                <div className="dropdown-menu-header border-bottom">
                  <div className="dropdown-header d-flex align-items-center py-3">
                    <h6 className="text-body mb-0 me-auto">Notificaciones</h6>
                    {unread > 0 && (
                      <button
                        type="button"
                        className="btn btn-link p-0 me-3 text-primary"
                        style={{ fontSize: '0.75rem' }}
                        onClick={markAllRead}
                      >
                        Marcar leídas
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-link p-0 text-muted"
                      title="Refrescar"
                      onClick={refresh}
                      disabled={loading}
                    >
                      <i className={`bx fs-4 bx-refresh ${loading ? 'bx-spin' : ''}`}></i>
                    </button>
                  </div>
                </div>
                <ul className="list-group list-group-flush">
                  {notifications.length === 0 && alerts.items.length === 0 ? (
                    <li className="list-group-item text-center text-muted py-4" style={{ fontSize: '0.85rem' }}>
                      <i className="bx bx-bell-off fs-4 mb-2 d-block"></i>
                      No hay notificaciones.
                    </li>
                  ) : (
                    <>
                      {notifications.map((notification) => (
                        <li
                          key={`notification-${notification.id}`}
                          className={`list-group-item list-group-item-action dropdown-notifications-item ${notification.leidaAt ? '' : 'bg-label-primary'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="d-flex">
                            <div className="flex-shrink-0 me-3">
                              <div className="avatar">
                                <span
                                  className="avatar-initial rounded-circle bg-label-primary text-primary"
                                  style={{ width: 35, height: 35, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                >
                                  <i className="bx bx-user-plus"></i>
                                </span>
                              </div>
                            </div>
                            <div className="flex-grow-1 min-w-0">
                              <h6 className="mb-1" style={{ fontSize: '0.85rem' }}>
                                {notification.titulo}
                                {!notification.leidaAt && (
                                  <span className="badge bg-primary rounded-pill ms-2" style={{ fontSize: '0.6rem' }}>Nueva</span>
                                )}
                              </h6>
                              <p className="mb-1 text-muted" style={{ fontSize: '0.75rem' }}>
                                {notification.mensaje}
                              </p>
                              <small className="text-muted" style={{ fontSize: '0.7rem' }}>
                                <i className="bx bx-time me-1"></i>
                                {formatDateTime(notification.createdAt)}
                              </small>
                            </div>
                          </div>
                        </li>
                      ))}

                      {alerts.items.map((item) => {
                        const isOverdue = alerts.overdue.includes(item)
                        return (
                          <li
                            key={`${item.solicitudId}-${item.id}`}
                            className="list-group-item list-group-item-action dropdown-notifications-item"
                            style={{ cursor: 'pointer' }}
                            onClick={() => navigate(`/solicitudes?auditId=${item.auditId}`)}
                          >
                            <div className="d-flex">
                              <div className="flex-shrink-0 me-3">
                                <div className="avatar">
                                  <span
                                    className={`avatar-initial rounded-circle ${isOverdue ? 'bg-label-danger text-danger' : 'bg-label-warning text-warning'}`}
                                    style={{ width: 35, height: 35, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                  >
                                    <i className={`bx ${isOverdue ? 'bx-error-circle' : 'bx-time-five'}`}></i>
                                  </span>
                                </div>
                              </div>
                              <div className="flex-grow-1 min-w-0">
                                <h6 className="mb-1" style={{ fontSize: '0.85rem' }}>
                                  {isOverdue ? 'Solicitud vencida' : 'Solicitud pendiente'}
                                </h6>
                                <p className="mb-1 text-muted text-truncate" style={{ fontSize: '0.75rem' }}>
                                  {item.detailRequest}
                                </p>
                                <small className="text-muted" style={{ fontSize: '0.7rem' }}>
                                  <i className="bx bx-file me-1"></i>
                                  Expediente {item.auditNumber || '—'}
                                  {item.dueDate ? ` · vence ${formatDate(item.dueDate)}` : ''}
                                </small>
                              </div>
                            </div>
                          </li>
                        )
                      })}
                    </>
                  )}
                </ul>
                <div className="dropdown-menu-footer border-top p-3 d-grid gap-2">
                  <Link to="/mis-auditorias" className="btn btn-primary text-uppercase" style={{ fontSize: '0.8rem' }}>
                    Ver mis auditorías
                  </Link>
                  <Link to="/solicitudes" className="btn btn-outline-secondary text-uppercase" style={{ fontSize: '0.8rem' }}>
                    Ver todas las solicitudes
                  </Link>
                </div>
              </Dropdown.Menu>
            </Dropdown>

            <Dropdown as={Nav.Item} className="navbar-dropdown dropdown-user">
              <Dropdown.Toggle as={Nav.Link} className="dropdown-toggle hide-arrow">
                <div className="avatar avatar-online">
                  <Image
                    src={avatar}
                    className="w-px-40 h-auto rounded-circle"
                    alt="Avatar"
                  />
                </div>
              </Dropdown.Toggle>

              <Dropdown.Menu className="dropdown-menu-end">
                <Dropdown.ItemText>
                  <div className="d-flex">
                    <div className="flex-shrink-0 me-3">
                      <div className="avatar avatar-online">
                        <Image
                          src={avatar}
                          className="w-px-40 h-auto rounded-circle"
                          alt="Avatar"
                        />
                      </div>
                    </div>
                    <div className="flex-grow-1">
                      <span className="fw-medium d-block">{user?.name}</span>
                      <small className="text-muted">{ROLE_LABELS[user?.rol] || user?.rol}</small>
                    </div>
                  </div>
                </Dropdown.ItemText>

                <Dropdown.Divider />

                <Dropdown.Item as={Link} to="/configuracion/perfil">
                  <i className="bx bx-user me-2"></i>
                  <span className="align-middle">Mi perfil</span>
                </Dropdown.Item>

                <Dropdown.Item onClick={() => setShowPasswordModal(true)}>
                  <i className="bx bx-key me-2"></i>
                  <span className="align-middle">Cambiar contraseña</span>
                </Dropdown.Item>

                <Dropdown.Divider />

                <Dropdown.Item onClick={handleLogout}>
                  <i className="bx bx-power-off me-2"></i>
                  <span className="align-middle">Cerrar sesión</span>
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </Nav>
        </div>
      </BSNavbar>

      <ChangePasswordModal
        show={showPasswordModal}
        onHide={() => setShowPasswordModal(false)}
      />
    </>
  )
}
