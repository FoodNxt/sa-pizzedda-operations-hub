import { FileText } from "lucide-react";

// Tasto icona da mettere accanto ad "Apri" (es. scarica)
export const AZIONE = "w-10 h-10 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center active:scale-95 transition disabled:opacity-50";

// Riga compatta di un documento: tutto su una riga anche sul telefono
export default function DocRiga({ icon: Icon = FileText, titolo, sottotitolo, daFirmare, firmato, onOpen, children }) {
  const tinta = daFirmare ? "bg-orange-100 text-orange-600" : firmato ? "bg-green-100 text-green-600" : "bg-slate-100 text-slate-500";

  return (
    <div className={`flex items-center gap-3 rounded-2xl border bg-white p-3 ${daFirmare ? "border-orange-300" : "border-slate-200"}`}>
      <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${tinta}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-snug font-bold text-slate-900 line-clamp-2">{titolo}</p>
        {sottotitolo && <p className="text-xs text-slate-500 truncate">{sottotitolo}</p>}
      </div>
      {children}
      {onOpen &&
        <button
          type="button"
          onClick={onOpen}
          className={`h-10 px-3.5 shrink-0 rounded-xl text-sm font-bold active:scale-95 transition ${daFirmare ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-[0_6px_14px_rgba(37,99,235,0.28)]" : "bg-blue-50 text-blue-700"}`}>
          {daFirmare ? "Firma" : "Apri"}
        </button>
      }
    </div>);
}