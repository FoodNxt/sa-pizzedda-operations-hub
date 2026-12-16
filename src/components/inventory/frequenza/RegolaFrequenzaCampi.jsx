import { GIORNI_SETTIMANA } from '@/lib/frequenzaInventario';

const TIPI = [
  { value: 'giornaliera', label: 'Ogni giorno' },
  { value: 'ogni_x_giorni', label: 'Ogni X giorni' },
  { value: 'giorni_settimana', label: 'Giorni della settimana' }
];

const oggi = () => new Date().toISOString().split('T')[0];

export default function RegolaFrequenzaCampi({ regola, onChange }) {
  const tipo = regola?.tipo || 'giornaliera';

  const setTipo = (t) => {
    if (t === 'ogni_x_giorni') onChange({ tipo: t, ogni_giorni: regola?.ogni_giorni || 2, data_partenza: regola?.data_partenza || oggi() });
    else if (t === 'giorni_settimana') onChange({ tipo: t, giorni_settimana: regola?.giorni_settimana || [] });
    else onChange({ tipo: t });
  };

  const toggleGiorno = (g) => {
    const attuali = regola?.giorni_settimana || [];
    onChange({ ...regola, giorni_settimana: attuali.includes(g) ? attuali.filter((x) => x !== g) : [...attuali, g] });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {TIPI.map((t) => (
          <button key={t.value} type="button" onClick={() => setTipo(t.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${tipo === t.value ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tipo === 'ogni_x_giorni' && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span>Ogni</span>
          <input type="number" min="1" value={regola?.ogni_giorni || ''}
            onChange={(e) => onChange({ ...regola, ogni_giorni: parseInt(e.target.value, 10) || 1 })}
            className="w-16 px-2 py-1 rounded-lg border border-slate-200 text-center" />
          <span>giorni, a partire dal</span>
          <input type="date" value={regola?.data_partenza || ''}
            onChange={(e) => onChange({ ...regola, data_partenza: e.target.value })}
            className="px-2 py-1 rounded-lg border border-slate-200" />
        </div>
      )}

      {tipo === 'giorni_settimana' && (
        <div className="flex flex-wrap gap-1.5">
          {GIORNI_SETTIMANA.map((g) => {
            const attivo = (regola?.giorni_settimana || []).includes(g.value);
            return (
              <button key={g.value} type="button" onClick={() => toggleGiorno(g.value)}
                className={`w-11 h-9 rounded-lg text-xs font-semibold border transition-colors ${attivo ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'}`}>
                {g.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}