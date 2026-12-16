import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Plus, X } from 'lucide-react';
import RegolaFrequenzaCampi from './RegolaFrequenzaCampi';

export default function FrequenzaDialog({ prodotto, frequenza, stores, onClose, onSave, saving }) {
  const [regola, setRegola] = useState({ tipo: 'giornaliera' });
  const [perStore, setPerStore] = useState({});
  const [storeDaAggiungere, setStoreDaAggiungere] = useState('');

  useEffect(() => {
    setRegola(frequenza?.regola || { tipo: 'giornaliera' });
    setPerStore(frequenza?.regole_per_store || {});
    setStoreDaAggiungere('');
  }, [prodotto?.id, frequenza]);

  if (!prodotto) return null;

  const storeLiberi = stores.filter((s) => !perStore[s.id]);
  const nomeStore = (id) => stores.find((s) => s.id === id)?.name || id;

  const aggiungiStore = (id) => {
    if (!id) return;
    setPerStore((prev) => ({ ...prev, [id]: { ...regola } }));
    setStoreDaAggiungere('');
  };

  const rimuoviStore = (id) => setPerStore((prev) => {
    const next = { ...prev };
    delete next[id];
    return next;
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{prodotto.nome}</DialogTitle>
          <p className="text-sm text-slate-500">Quando il prodotto viene chiesto nel form inventario</p>
        </DialogHeader>

        <div className="space-y-5">
          <section className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">Tutti i locali</p>
            <RegolaFrequenzaCampi regola={regola} onChange={setRegola} />
          </section>

          {Object.entries(perStore).map(([storeId, r]) => (
            <section key={storeId} className="rounded-xl border border-blue-200 bg-blue-50/40 p-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">{nomeStore(storeId)}</p>
                <button type="button" onClick={() => rimuoviStore(storeId)} className="p-1 rounded-md text-slate-400 hover:text-red-600" title="Usa la frequenza di tutti i locali">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <RegolaFrequenzaCampi regola={r} onChange={(nr) => setPerStore((prev) => ({ ...prev, [storeId]: nr }))} />
            </section>
          ))}

          {storeLiberi.length > 0 && (
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-slate-400" />
              <select value={storeDaAggiungere} onChange={(e) => aggiungiStore(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white">
                <option value="">Imposta una frequenza diversa per un locale…</option>
                {storeLiberi.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-slate-600 hover:bg-slate-100">Annulla</button>
            <button type="button" disabled={saving} onClick={() => onSave({ regola, regole_per_store: perStore })}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Salva
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}