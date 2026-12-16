import { Users } from "lucide-react";

const COLORI = { Pizzaiolo: "bg-orange-100 text-orange-700", Cassiere: "bg-blue-100 text-blue-700" };

export default function TurnoColleghi({ colleghi }) {
  if (colleghi.length === 0) return null;

  return (
    <div className="border-t border-slate-200 pt-4">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
        <Users className="w-4 h-4" /> Colleghi in turno con te
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {colleghi.map((c) =>
          <div key={c.id} className="flex items-center gap-3 px-3 py-2 rounded-2xl bg-slate-50">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${COLORI[c.ruolo] || "bg-purple-100 text-purple-700"}`}>
              {(c.dipendente_nome || "?").substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">{c.dipendente_nome}</p>
              <p className="text-xs text-slate-500">{c.ruolo} • {c.ora_inizio}-{c.ora_fine}</p>
            </div>
          </div>
        )}
      </div>
    </div>);
}