import { Pencil } from "lucide-react";

export default function ProfiloHeader({ user, editing, onEdit }) {
  const nome = user?.nome_cognome || user?.full_name || "Nome non impostato";
  const ruoli = user?.ruoli_dipendente || [];

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-[0_8px_24px_rgba(40,50,110,0.08)] p-4">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 shrink-0 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
          <span className="text-2xl font-extrabold text-white">{nome.charAt(0).toUpperCase()}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl leading-tight font-extrabold text-slate-900 truncate">{nome}</h2>
          <p className="text-sm text-slate-500 truncate">{user?.email}</p>
        </div>
      </div>

      {ruoli.length > 0 &&
        <div className="mt-3 flex flex-wrap gap-1.5">
          {ruoli.map((ruolo) =>
            <span key={ruolo} className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">{ruolo}</span>
          )}
        </div>
      }

      {!editing &&
        <button
          type="button"
          onClick={onEdit}
          className="mt-4 w-full h-12 rounded-2xl bg-blue-50 text-blue-700 font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition">
          <Pencil className="w-4 h-4" />
          Modifica i miei dati
        </button>
      }
    </div>);
}