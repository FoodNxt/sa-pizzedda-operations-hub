import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { PackageCheck } from "lucide-react";

// Scheda di un ordine in attesa: si tocca per confermare la ricezione
export default function OrdineCard({ ordine, title, materiePrime, onOpen }) {
  const totale = ordine.prodotti.reduce((sum, p) => {
    const iva = materiePrime.find((m) => m.id === p.prodotto_id)?.iva_percentuale ?? p.iva_percentuale ?? 22;
    return sum + (p.prezzo_unitario || 0) * (1 + iva / 100) * p.quantita_ordinata;
  }, 0);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-[0_8px_24px_rgba(40,50,110,0.08)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg leading-tight font-extrabold text-slate-900 truncate">{title}</h3>
          {ordine.data_invio &&
            <p className="text-sm text-slate-500 mt-0.5">
              Inviato {format(parseISO(ordine.data_invio), "d MMM, HH:mm", { locale: it })}
            </p>
          }
        </div>
        <div className="text-right shrink-0">
          <p className="text-base font-extrabold text-slate-900 tabular-nums">€{totale.toFixed(2)}</p>
          <p className="text-xs text-slate-500">IVA inclusa</p>
        </div>
      </div>

      <p className="mt-2.5 text-sm text-slate-600 line-clamp-2">
        <span className="font-bold text-slate-900">{ordine.prodotti.length} prodotti:</span>{" "}
        {ordine.prodotti.map((p) => p.nome_prodotto).join(", ")}
      </p>

      <button
        type="button"
        onClick={() => onOpen(ordine)}
        className="mt-3.5 w-full h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(37,99,235,0.28)] active:scale-[0.98] transition">
        <PackageCheck className="w-5 h-5" />
        Conferma ricezione
      </button>
    </div>);
}