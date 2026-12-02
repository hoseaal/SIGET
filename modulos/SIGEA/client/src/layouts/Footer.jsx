export default function Footer () {
  return (
    <footer className="content-footer footer bg-footer-theme">
      <div className="container-xxl d-flex flex-wrap justify-content-between py-2 flex-md-row flex-column">
        <div className="mb-2 mb-md-0">
          © {new Date().getFullYear()}, Contraloría del Estado Táchira
        </div>
        <div className="text-muted small">Dirección de Auditoría</div>
      </div>
    </footer>
  )
}
