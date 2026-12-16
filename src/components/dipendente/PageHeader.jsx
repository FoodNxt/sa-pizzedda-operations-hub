// Intestazione di pagina unica per l'area dipendente
export default function PageHeader({ title, subtitle }) {
  return (
    <div className="min-w-0">
      <h1 className="text-2xl font-extrabold text-slate-900 leading-tight">{title}</h1>
      {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
  );
}