import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/AuthContext.jsx'

const logoContraloria = '/assets/img/logo-contraloria-home2.png'

export default function LoginPage () {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ ci: '', password: '' })
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate to="/" replace />

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.ci.trim() || !form.password) {
      toast.warning('Ingrese cédula y contraseña')
      return
    }

    setSubmitting(true)
    try {
      await login(Number(form.ci.trim()), form.password)
      toast.success('Bienvenido al módulo SIGEA')
      navigate('/', { replace: true })
    } catch (error) {
      toast.error(error.message || 'No se pudo iniciar sesión')
      setForm((current) => ({ ...current, password: '' }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container-xxl">
      <div className="authentication-wrapper authentication-basic container-p-y">
        <div className="authentication-inner">
          <div className="card">
            <div className="card-body">
              <div className="app-brand justify-content-center">
                <Link to="/" className="app-brand-link gap-2">
                  <span className="app-brand-logo demo">
                    <img
                      src={logoContraloria}
                      alt="Contraloría del Estado Táchira"
                      style={{ width: 32, height: 'auto' }}
                    />
                  </span>
                  <span className="app-brand-text demo text-body fw-bold">SIGEA</span>
                </Link>
              </div>

              <h4 className="mb-2">Bienvenido a SIGEA</h4>
              <p className="mb-4">Ingrese sus credenciales para acceder al sistema de auditorías.</p>

              <form id="formAuthentication" className="mb-3" onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="ci" className="form-label">Cédula</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="form-control"
                    id="ci"
                    name="ci"
                    value={form.ci}
                    onChange={handleChange}
                    placeholder="Ingrese su cédula"
                    autoComplete="username"
                    autoFocus
                  />
                </div>

                <div className="mb-3 form-password-toggle">
                  <label className="form-label" htmlFor="password">Contraseña</label>
                  <div className="input-group input-group-merge">
                    <input
                      type="password"
                      id="password"
                      name="password"
                      className="form-control"
                      value={form.password}
                      onChange={handleChange}
                      autoComplete="current-password"
                      placeholder="&#xb7;&#xb7;&#xb7;&#xb7;&#xb7;&#xb7;&#xb7;&#xb7;&#xb7;&#xb7;"
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <button className="btn btn-primary d-grid w-100" type="submit" disabled={submitting}>
                    {submitting ? 'Ingresando...' : 'Ingresar'}
                  </button>
                </div>
              </form>

              <p className="text-center mb-0 text-muted" style={{ fontSize: '0.78rem' }}>
                Contraloría del Estado Táchira
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
