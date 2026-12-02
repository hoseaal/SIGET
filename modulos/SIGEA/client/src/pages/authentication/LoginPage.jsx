import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Alert } from 'react-bootstrap'
import { useAuth } from '../../context/AuthContext.jsx'
import AuthWrapper from './AuthWrapper.jsx'

export default function LoginPage () {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ ci: '', password: '' })
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState({ type: null, message: '' })

  if (!loading && user) return <Navigate to="/" replace />

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFeedback({ type: null, message: '' })

    if (!form.ci.trim() || !form.password) {
      setFeedback({ type: 'danger', message: 'Ingrese cédula y contraseña' })
      return
    }

    setSubmitting(true)
    try {
      await login(Number(form.ci.trim()), form.password)
      setFeedback({ type: 'success', message: 'Iniciando sesión...' })
      setTimeout(() => navigate('/', { replace: true }), 800)
    } catch (error) {
      setFeedback({ type: 'danger', message: error.message || 'No se pudo iniciar sesión' })
      setForm((current) => ({ ...current, password: '' }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthWrapper>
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

        {feedback.type && (
          <Alert variant={feedback.type} className="mb-0">
            {feedback.message}
          </Alert>
        )}
      </form>

      <p className="text-center mb-0 text-muted" style={{ fontSize: '0.78rem' }}>
        Contraloría del Estado Táchira
      </p>
    </AuthWrapper>
  )
}
