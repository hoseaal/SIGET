import { Link } from 'react-router-dom'
import './page-auth.css'

const logoContraloria = `${import.meta.env.BASE_URL}assets/img/logo-contraloria-home2.png`

export default function AuthWrapper ({ children }) {
  return (
    <div className="container-xxl">
      <div className="authentication-wrapper authentication-basic container-p-y">
        <div className="authentication-inner">
          <div className="card">
            <div className="card-body">
              <div className="app-brand justify-content-center">
                <Link to="/login" className="app-brand-link gap-2">
                  <span className="app-brand-logo demo">
                    <img
                      src={logoContraloria}
                      alt="Contraloría del Estado Táchira"
                      style={{ width: 30, height: 'auto' }}
                    />
                  </span>
                  <span className="app-brand-text demo text-body fw-bold">SIGEA</span>
                </Link>
              </div>
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
