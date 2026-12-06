import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute.jsx'
import DashboardLayout from '../layouts/DashboardLayout.jsx'
import LoginPage from '../pages/authentication/LoginPage.jsx'
import DashboardPage from '../pages/dashboard/DashboardPage.jsx'
import ForbiddenPage from '../pages/authentication/ForbiddenPage.jsx'
import NotFoundPage from '../pages/authentication/NotFoundPage.jsx'
import UsuariosPage from '../pages/usuarios/UsuariosPage.jsx'
import EntesPage from '../pages/entes/EntesPage.jsx'
import ExpedientesPage from '../pages/expedientes/ExpedientesPage.jsx'
import ExpedienteDetallePage from '../pages/expedientes/ExpedienteDetallePage.jsx'
import SolicitudesPage from '../pages/solicitudes/SolicitudesPage.jsx'
import CedulasPage from '../pages/cedulas/CedulasPage.jsx'
import PlantillasPage from '../pages/plantillas/PlantillasPage.jsx'
import PerfilPage from '../pages/configuracion/PerfilPage.jsx'
import { rolesFor } from '../utils/permissions.js'

export default function AppRoutes () {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="403" element={<ForbiddenPage />} />
        <Route path="*" element={<NotFoundPage />} />
        <Route path="configuracion" element={<Navigate to="/configuracion/perfil" replace />} />
        <Route path="configuracion/perfil" element={<PerfilPage />} />
        <Route
          path="configuracion/usuarios"
          element={
            <ProtectedRoute allowedRoles={rolesFor('users', 'view')}>
              <UsuariosPage />
            </ProtectedRoute>
          }
        />
        <Route path="usuarios" element={<Navigate to="/configuracion/usuarios" replace />} />
        <Route
          path="entes"
          element={
            <ProtectedRoute allowedRoles={rolesFor('entes', 'view')}>
              <EntesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="expedientes"
          element={
            <ProtectedRoute allowedRoles={rolesFor('expedientes', 'view')}>
              <ExpedientesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="expedientes/:id"
          element={
            <ProtectedRoute allowedRoles={rolesFor('expedientes', 'view')}>
              <ExpedienteDetallePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="mis-auditorias"
          element={
            <ProtectedRoute allowedRoles={rolesFor('expedientes', 'view')}>
              <ExpedientesPage mine />
            </ProtectedRoute>
          }
        />
        <Route
          path="solicitudes"
          element={
            <ProtectedRoute allowedRoles={rolesFor('solicitudes', 'view')}>
              <SolicitudesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="cedulas"
          element={
            <ProtectedRoute allowedRoles={rolesFor('cedulas', 'view')}>
              <CedulasPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="plantillas"
          element={
            <ProtectedRoute allowedRoles={rolesFor('plantillas', 'view')}>
              <PlantillasPage />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  )
}
