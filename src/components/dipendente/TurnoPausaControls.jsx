import moment from "moment";
import { Coffee, Loader2 } from "lucide-react";

export default function TurnoPausaControls({ turno, now, pauseConfig, pausaInCorso, condizioniPausa, iniziaPausaMutation, finisciPausaMutation }) {
  if (pausaInCorso) {
    const fine = moment(pausaInCorso.inizio_pausa).add(pauseConfig.durata_pausa_minuti, "minutes");
    const diffMs = Math.max(0, fine.diff(now));
    const resto = `${String(Math.floor(diffMs / 60000)).padStart(2, "0")}:${String(Math.floor(diffMs % 60000 / 1000)).padStart(2, "0")}`;

    return (
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-amber-800">
            <Coffee className="w-5 h-5" /> Pausa in Corso
          </div>
          <span className="text-2xl font-extrabold text-amber-700 tabular-nums">{resto}</span>
        </div>
        <p className="text-sm text-amber-700 mt-1 mb-3">Durata prevista: {pauseConfig.durata_pausa_minuti} minuti</p>
        <button
          onClick={() => finisciPausaMutation.mutate(pausaInCorso)}
          disabled={finisciPausaMutation.isPending}
          className="w-full h-12 rounded-xl bg-amber-500 text-white font-bold flex items-center justify-center transition active:scale-[0.98] disabled:opacity-60">
          {finisciPausaMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Termina Pausa"}
        </button>
      </div>);
  }

  const off = !condizioniPausa.canPause || iniziaPausaMutation.isPending;

  return (
    <div>
      <button
        onClick={() => iniziaPausaMutation.mutate(turno)}
        disabled={off}
        className={`w-full h-12 rounded-xl font-semibold flex items-center justify-center gap-2 transition active:scale-[0.98] ${off ? "bg-slate-100 text-slate-400 cursor-not-allowed" : "bg-slate-100 text-slate-800 active:bg-slate-200"}`}>
        {iniziaPausaMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Coffee className="w-5 h-5" /> Inizia Pausa</>}
      </button>
      {!condizioniPausa.canPause && condizioniPausa.reason &&
        <p className="text-xs text-center mt-2 text-slate-500">{condizioniPausa.reason}</p>
      }
    </div>);
}