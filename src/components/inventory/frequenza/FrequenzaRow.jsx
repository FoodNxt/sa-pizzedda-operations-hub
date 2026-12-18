import { ChevronRight } from 'lucide-react';
import { descriviRegola } from '@/lib/frequenzaInventario';

export default function FrequenzaRow({ prodotto, frequenza, stores, onClick }) {
  const eccezioni = Object.entries(frequenza?.regole_per_store || {});
  const generale = descriviRegola(frequenza?.regola);
  const nomeStore = (id) => stores.find((s) => s.id === id)?.name || '?';

  return (
    <button type="button" onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 transition-colors">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-slate-800 truncate">{prodotto.nome}</p>
        <p className="text-xs text-slate-500">{prodotto.categoria} · {prodotto.posizione}</p>
      </div>
      <div className="flex flex-wrap justify-end gap-1.5 max-w-[60%]">
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${generale === 'Ogni giorno' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-100 text-emerald-800'}`}>
          {generale}
        </span>
        {eccezioni.map(([storeId, r]) => (
          <span key={storeId} className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            {nomeStore(storeId)}: {descriviRegola(r)}
          </span>
        ))}
      </div>
      <ChevronRight className="w-4 h-4 text-slate-300 flex-shrink-0" />
    </button>
  );
}