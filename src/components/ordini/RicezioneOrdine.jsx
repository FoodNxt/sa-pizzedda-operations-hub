import { X, Camera, Loader2, CheckCircle } from "lucide-react";
import RigaRicezione from "./RigaRicezione";

// Form a tutto schermo per confermare la ricezione di un ordine
export default function RicezioneOrdine({
  ordine, materiePrime, quantita, confermati, onQuantita, onConferma,
  foto, caricandoFoto, onFoto, onRimuoviFoto, onAscolta, inAscolto,
  inCorso, onChiudi, onCompleta
}) {
  const prodotti = ordine.prodotti.filter((p) => p.quantita_ordinata > 0);
  const fatti = prodotti.filter((p) => confermati[p.prodotto_id]).length;
  const mancanti = prodotti.length - fatti;
  const bloccato = mancanti > 0 || inCorso;

  return (
    <div className="fixed inset-0 z-[120] bg-slate-50 flex flex-col">
      <div className="bg-white border-b border-slate-200 px-3 pb-3" style={{ paddingTop: "calc(0.75rem + env(safe-area-inset-top))" }}>
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onChiudi}
              aria-label="Chiudi"
              className="w-11 h-11 shrink-0 rounded-full bg-slate-100 flex items-center justify-center active:scale-95 transition">
              <X className="w-5 h-5 text-slate-700" />
            </button>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-slate-900 leading-tight">Conferma ricezione</h2>
              <p className="text-sm text-slate-500 truncate">{ordine.fornitore} · {ordine.store_name}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full rounded-full bg-green-500 transition-all" style={{ width: `${prodotti.length ? fatti / prodotti.length * 100 : 0}%` }} />
            </div>
            <span className="text-sm font-bold text-slate-700 tabular-nums">{fatti} di {prodotti.length}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3">
        <div className="max-w-2xl mx-auto space-y-3">
          {prodotti.map((prod) =>
            <RigaRicezione
              key={prod.prodotto_id}
              prod={prod}
              fotoUrl={materiePrime.find((m) => m.id === prod.prodotto_id)?.foto_url}
              quantita={quantita[prod.prodotto_id] || 0}
              confermato={!!confermati[prod.prodotto_id]}
              onQuantita={(v) => onQuantita(prod.prodotto_id, v)}
              onConferma={(v) => onConferma(prod.prodotto_id, v)}
              onAscolta={onAscolta}
              inAscolto={inAscolto === prod.nome_prodotto} />
          )}

          <div className="bg-white rounded-3xl border border-slate-200 p-4 space-y-3">
            <label className="w-full h-14 rounded-2xl border-2 border-dashed border-slate-300 flex items-center justify-center gap-2 text-base font-bold text-slate-700 active:bg-slate-100 transition cursor-pointer">
              {caricandoFoto ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
              {caricandoFoto ? "Caricamento..." : "Foto del DDT (facoltativa)"}
              <input type="file" accept="image/*" multiple onChange={onFoto} disabled={caricandoFoto} className="hidden" />
            </label>
            {foto.length > 0 &&
              <div className="grid grid-cols-3 gap-2">
                {foto.map((url, idx) =>
                  <div key={url} className="relative rounded-2xl overflow-hidden">
                    <img src={url} alt={`DDT ${idx + 1}`} className="w-full h-24 object-cover" />
                    <button
                      type="button"
                      onClick={() => onRimuoviFoto(idx)}
                      aria-label="Togli foto"
                      className="absolute top-1 right-1 w-9 h-9 rounded-full bg-slate-900/80 text-white flex items-center justify-center">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            }
          </div>
        </div>
      </div>

      <div className="bg-white border-t border-slate-200 px-3 pt-3" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
        <button
          type="button"
          onClick={onCompleta}
          disabled={bloccato}
          className={`max-w-2xl mx-auto w-full h-14 rounded-2xl flex items-center justify-center gap-2 text-lg font-bold transition active:scale-[0.98] ${bloccato ? "bg-slate-200 text-slate-500" : "bg-green-600 text-white shadow-lg"}`}>
          {inCorso ? <Loader2 className="w-6 h-6 animate-spin" /> : <CheckCircle className="w-6 h-6" />}
          {mancanti > 0 ? `Ancora ${mancanti} da confermare` : "Completa ordine"}
        </button>
      </div>
    </div>);
}