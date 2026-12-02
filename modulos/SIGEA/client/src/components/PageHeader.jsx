export default function PageHeader ({ title, subtitle, children }) {
  return (
    <div className="page-head">
      <div>
        <h4>{title}</h4>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="d-flex gap-2 flex-wrap">{children}</div>}
    </div>
  )
}
