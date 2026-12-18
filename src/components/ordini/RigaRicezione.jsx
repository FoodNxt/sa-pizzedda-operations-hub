import { Minus, Plus, Check, Volume2, Pencil } from "lucide-react";

const STEP = "w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center transition active:scale-95";

// Una riga del form di ricezione: quantità con tasti grandi e conferma
export default function RigaRicezione({ prod, fotoUrl, quantita, confermato, onQuantita, onConferma, onAscolta, inAscolto }) {
  const uguale = quantita === prod.quantita_ordinata;
  const cambia = (delta) => onQuantita(Math.max(0, Math.round((quantita + delta) * 100) / 100));

  if (confermato) {
    return (
      <button
        type="button"
        onClick={() => onConferma(false)}
        className="w-full flex items-center gap-3 rounded-2xl bg-green-50 border border-green-200 px-3.5 py-3 text-left active:scale-[0.99] transition">
        <span className="w-9 h-9 shrink-0 rounded-full bg-green-600 flex items-center justify-center">
          <Check className="w-5 h-5 text-white" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-slate-900 truncate">{prod.nome_prodotto}</span>
          <span className={`block text-sm ${uguale ? "text-green-700" : "text-orange-600 font-semibold"}`}>
            Ricevuto {quantita} {prod.unita_misura}{!uguale && ` su ${prod.quantita_ordinata}`}
          </span>
        </span>
        <Pencil className="w-4 h-4 shrink-0 text-slate-400" />
      </button>);
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-[0_8px_24px_rgba(40,50,110,0.08)] p-4 space-y-3">
      <div className="flex items-center gap-3">
        {fotoUrl && <img src={fotoUrl} alt={prod.nome_prodotto} className="w-14 h-14 shrink-0 rounded-2xl object-cover" />}
        <div className="flex-1 min-w-0">
          <p className="text-lg leading-tight font-extrabold text-slate-900">{prod.nome_prodotto}</p>
          <p className="text-sm text-slate-500 mt-0.5">Ordinato: {prod.quantita_ordinata} {prod.unita_misura}</p>
        </div>
        <button
          type="button"
          onClick={() => onAscolta(prod.nome_prodotto)}
          aria-label="Ascolta il nome"
          className="w-11 h-11 shrink-0 rounded-full bg-slate-100 flex items-center justify-center active:scale-95 transition">
          <Volume2 className={`w-5 h-5 ${inAscolto ? "text-blue-600 animate-pulse" : "text-slate-600"}`} />
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button type="button" onClick={() => cambia(-1)} aria-label="Togli" className={`${STEP} bg-slate-100 text-slate-800`}>
          <Minus className="w-7 h-7" />
        </button>
        <div className={`flex-1 h-14 rounded-2xl border-2 flex flex-col items-center justify-center ${uguale ? "border-slate-200" : "border-orange-300 bg-orange-50"}`}>
          <input
            type="number"
            inputMode="decimal"
            step="0.1"
            value={quantita}
            onFocus={(e) => e.target.select()}
            onChange={(e) => onQuantita(parseFloat(e.target.value) || 0)}
            aria-label="Quantità ricevuta"
            className="w-full bg-transparent text-center text-2xl leading-none font-extrabold text-slate-900 tabular-nums outline-none" />
          <span className="text-[11px] text-slate-500 leading-none mt-1">{prod.unita_misura} ricevuti</span>
        </div>
        <button type="button" onClick={() => cambia(1)} aria-label="Aggiungi" className={`${STEP} bg-slate-100 text-slate-800`}>
          <Plus className="w-7 h-7" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onConferma(true)}
        className="w-full h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white text-lg font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(37,99,235,0.28)] active:scale-[0.98] transition">
        <Check className="w-6 h-6" />
        Conferma
      </button>
    </div>);
}