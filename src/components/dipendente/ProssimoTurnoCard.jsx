import moment from "moment";
import { motion } from "framer-motion";
import { Clock, Timer, MapPin, Users, LogIn, LogOut, Loader2, AlertTriangle, CheckCircle } from "lucide-react";
import TurnoPausaControls from "./TurnoPausaControls";
import TurnoColleghi from "./TurnoColleghi";

const BTN = "w-full h-[60px] rounded-2xl flex items-center justify-center gap-2 text-lg font-bold transition active:scale-[0.98]";
const BTN_OFF = "bg-slate-200 text-slate-400 cursor-not-allowed";

export default function ProssimoTurnoCard({
  turno, status, now, storeName, readOnly, tipoTurnoConfigs, onScambia, onTimbra,
  loadingGPS, timbraPending, onRequestGPS, pausa, colleghi
}) {
  const inCorso = status.inCorso;
  const turnoStart = moment(`${turno.data} ${turno.ora_inizio}`);
  const diffMs = turnoStart.diff(now);
  const ore = Math.floor(diffMs / 3600000);
  const minuti = Math.floor(diffMs % 3600000 / 60000);
  const giorno = new Date(`${turno.data}T00:00:00`).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });

  const tipoConfig = tipoTurnoConfigs.find((tc) => tc.tipo_turno === (turno.tipo_turno || "Normale"));
  const richiedeTimbratura = !tipoConfig || tipoConfig.richiede_timbratura !== false;
  const puoScambiare = !readOnly && !inCorso && !turno.timbratura_entrata && !turno.timbratura_uscita && turnoStart.isAfter(moment());
  const timbraOff = !status.canTimbra || loadingGPS || timbraPending;
  const durata = status.durataLavorata;
  const due = (n) => String(n).padStart(2, "0");

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="bg-white rounded-3xl border border-slate-200 shadow-[0_8px_24px_rgba(40,50,110,0.08)] p-5 space-y-4">

      <div className="flex items-center justify-between gap-3 min-h-[40px]">
        <div className="flex items-center gap-2 text-slate-500 text-[13px] font-bold uppercase tracking-wider">
          {inCorso ? <Timer className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
          {inCorso ? "Turno in Corso" : "Prossimo Turno"}
        </div>
        {puoScambiare && (turno.richiesta_scambio?.stato === "pending" ?
          <span className="px-3 py-2 rounded-full bg-amber-100 text-amber-800 text-sm font-semibold">Scambio richiesto</span> :
          <button
            onClick={() => onScambia(turno)}
            className="h-11 px-4 rounded-full bg-slate-100 text-slate-800 text-sm font-semibold flex items-center gap-2 transition active:scale-95 active:bg-slate-200">
            <Users className="w-4 h-4" /> Scambia
          </button>)}
      </div>

      {!inCorso && diffMs > 0 &&
        <div className="rounded-2xl bg-slate-100 px-5 py-4 flex items-baseline gap-2">
          <span className="text-5xl font-extrabold text-blue-600 leading-none tabular-nums">
            {ore < 2 ? `${ore}h ${minuti}m` : `${ore}h`}
          </span>
          <span className="text-base text-slate-500">al turno</span>
        </div>
      }

      {inCorso && durata &&
        <div className="rounded-2xl bg-green-50 border border-green-200 px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-green-700 font-bold">
              <span className="relative flex w-2.5 h-2.5">
                <span className="absolute inset-0 rounded-full bg-green-500 animate-ping" />
                <span className="relative w-2.5 h-2.5 rounded-full bg-green-600" />
              </span>
              In servizio
            </div>
            <span className="text-3xl font-extrabold text-green-800 tabular-nums">
              {due(Math.floor(durata.asHours()))}:{due(durata.minutes())}:{due(durata.seconds())}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
            <span className="text-green-700">Entrata: {moment(turno.timbratura_entrata).format("HH:mm")}</span>
            {status.minutesToEnd > 0 ?
              <span className="text-orange-600 font-medium">Mancano {status.minutesToEnd} min alla fine</span> :
              <span className="text-green-700 font-medium flex items-center gap-1"><CheckCircle className="w-4 h-4" /> Puoi timbrare l'uscita</span>
            }
          </div>
        </div>
      }

      <div>
        <div className="text-[26px] leading-tight font-extrabold text-slate-900 capitalize">{giorno}</div>
        <div className="mt-3 flex items-center gap-2 text-[22px] font-bold text-slate-900 tabular-nums">
          <Clock className="w-5 h-5 text-slate-400 shrink-0" />
          {turno.ora_inizio} – {turno.ora_fine}
        </div>
        <div className="mt-1.5 flex items-center gap-2 text-base">
          <MapPin className="w-5 h-5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-800">{storeName}</span>
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          <span className="text-slate-500">{turno.ruolo}</span>
        </div>
        {turno.tipo_turno && turno.tipo_turno !== "Normale" &&
          <div className="mt-3 inline-flex px-3 py-1.5 rounded-full bg-purple-100 text-purple-700 text-[13px] font-semibold">
            {turno.tipo_turno}
          </div>
        }
        {turno.is_prova &&
          <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-2xl">
            <p className="text-xs font-bold text-purple-800">🧪 TURNO DI PROVA</p>
            <p className="text-xs text-purple-700 mt-1">Oggi hai un candidato in prova. Valuta le sue performance durante il turno.</p>
          </div>
        }
      </div>

      {!readOnly && !inCorso && !turno.timbratura_entrata && richiedeTimbratura &&
        <div className="space-y-2.5">
          <button
            onClick={() => onTimbra(turno, "entrata")}
            disabled={timbraOff}
            className={`${BTN} ${timbraOff ? BTN_OFF : "bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-[0_8px_20px_rgba(37,99,235,0.28)]"}`}>
            {loadingGPS ? <Loader2 className="w-6 h-6 animate-spin" /> : <LogIn className="w-6 h-6" />}
            Timbra Entrata
          </button>
          {!status.canTimbra && status.reason &&
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-100 px-3.5 py-2.5 text-sm font-medium text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {status.reason}
            </div>
          }
          {status.needsGPS &&
            <button onClick={onRequestGPS} className="w-full h-11 text-sm font-semibold text-blue-600">
              Clicca qui per attivare il GPS
            </button>
          }
        </div>
      }

      {!readOnly && inCorso && pausa.pauseConfig && <TurnoPausaControls turno={turno} now={now} {...pausa} />}

      {!readOnly && inCorso &&
        <div className="space-y-2.5 pt-1">
          <button
            onClick={() => onTimbra(turno, "uscita")}
            disabled={timbraOff}
            className={`${BTN} ${timbraOff ? BTN_OFF : "bg-slate-900 text-white shadow-lg"}`}>
            {loadingGPS ? <Loader2 className="w-6 h-6 animate-spin" /> : <LogOut className="w-6 h-6" />}
            Timbra Uscita
          </button>
          {!status.canTimbra && status.reason &&
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-100 px-3.5 py-2.5 text-sm font-medium text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {status.reason}
            </div>
          }
        </div>
      }

      <TurnoColleghi colleghi={colleghi} />
    </motion.div>);
}