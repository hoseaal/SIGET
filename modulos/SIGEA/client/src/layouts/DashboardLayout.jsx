import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar.jsx'
import Navbar from './Navbar.jsx'
import Footer from './Footer.jsx'

export default function DashboardLayout () {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className={`layout-wrapper layout-content-navbar ${menuOpen ? 'menu-open' : ''}`}>
      <div className="layout-container">
        <Sidebar onClose={() => setMenuOpen(false)} />

        <div className="layout-page">
          <Navbar onToggle={() => setMenuOpen(true)} />

          <div className="content-wrapper">
            <div className="container-xxl flex-grow-1 container-p-y">
              <Outlet />
            </div>

            <Footer />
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
