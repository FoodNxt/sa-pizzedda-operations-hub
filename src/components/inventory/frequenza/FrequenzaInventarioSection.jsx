import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { CalendarClock, Search, Loader2 } from 'lucide-react';
import NeumorphicCard from '@/components/neumorphic/NeumorphicCard';
import { prodottiNelForm } from '@/lib/frequenzaInventario';
import FrequenzaRow from './FrequenzaRow';
import RiepilogoVociSettimana from './RiepilogoVociSettimana';
import FrequenzaDialog from './FrequenzaDialog';

const POSIZIONI = ['Tutti', 'Negozio', 'Cantina', 'Semilavorato'];

export default function FrequenzaInventarioSection() {
  const queryClient = useQueryClient();
  const [cerca, setCerca] = useState('');
  const [posizione, setPosizione] = useState('Tutti');
  const [aperto, setAperto] = useState(null);

  const { data: stores = [] } = useQuery({
    queryKey: ['stores-attivi'],
    queryFn: async () => (await base44.entities.Store.list()).filter((s) => s.status === 'active'),
  });

  const { data: catalogo, isLoading } = useQuery({
    queryKey: ['catalogo-frequenza-inventario'],
    queryFn: async () => {
      const [mp, ricette] = await Promise.all([
        base44.entities.MateriePrime.filter({ attivo: true }),
        base44.entities.Ricetta.filter({ is_semilavorato: true, mostra_in_form_inventario: true }),
      ]);
      return { mp, ricette };
    },
  });

  // Solo i prodotti che compaiono nel form di almeno un locale
  const prodotti = useMemo(() => {
    if (!catalogo) return [];
    const visti = new Map();
    stores.forEach((s) => {
      const { negozio, cantina, semilavorati } = prodottiNelForm(catalogo.mp, catalogo.ricette, s.id);
      negozio.forEach((p) => visti.set(p.id, { id: p.id, tipo: 'materia_prima', nome: p.nome_prodotto, categoria: p.categoria || 'Altro', posizione: 'Negozio' }));
      cantina.forEach((p) => visti.set(p.id, { id: p.id, tipo: 'materia_prima', nome: p.nome_prodotto, categoria: p.categoria || 'Altro', posizione: 'Cantina' }));
      semilavorati.forEach((r) => visti.set(r.id, { id: r.id, tipo: 'semilavorato', nome: r.nome_prodotto, categoria: 'Semilavorati', posizione: 'Semilavorato' }));
    });
    return [...visti.values()].sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nome.localeCompare(b.nome));
  }, [catalogo, stores]);

  const { data: frequenze = [] } = useQuery({
    queryKey: ['frequenze-inventario'],
    queryFn: () => base44.entities.FrequenzaInventario.list(),
  });

  const mappa = useMemo(() => Object.fromEntries(frequenze.map((f) => [f.prodotto_id, f])), [frequenze]);

  const visibili = prodotti.filter((p) =>
    (posizione === 'Tutti' || p.posizione === posizione) &&
    p.nome.toLowerCase().includes(cerca.toLowerCase())
  );

  const salva = useMutation({
    mutationFn: async (dati) => {
      const esistente = mappa[aperto.id];
      const record = { prodotto_id: aperto.id, prodotto_tipo: aperto.tipo, prodotto_nome: aperto.nome, ...dati };
      return esistente ? base44.entities.FrequenzaInventario.update(esistente.id, record) : base44.entities.FrequenzaInventario.create(record);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['frequenze-inventario'] });
      setAperto(null);
    },
  });

  return (
    <NeumorphicCard className="p-0 overflow-hidden">
      <div className="p-5 border-b border-slate-100 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-100 rounded-xl"><CalendarClock className="w-5 h-5 text-emerald-700" /></div>
          <div>
            <h2 className="font-bold text-slate-800">Frequenza Inventario</h2>
            <p className="text-sm text-slate-500">Quando ogni prodotto viene chiesto nel form inventario, per tutti i locali o per un locale specifico</p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={cerca} onChange={(e) => setCerca(e.target.value)} placeholder="Cerca prodotto"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div className="flex gap-1 overflow-x-auto">
            {POSIZIONI.map((p) => (
              <button key={p} type="button" onClick={() => setPosizione(p)}
                className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap ${posizione === p ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <RiepilogoVociSettimana catalogo={catalogo} stores={stores} frequenze={frequenze} />

      {isLoading ? (
        <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
      ) : (
        <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {visibili.map((p) => (
            <FrequenzaRow key={p.id} prodotto={p} frequenza={mappa[p.id]} stores={stores} onClick={() => setAperto(p)} />
          ))}
          {visibili.length === 0 && <p className="py-10 text-center text-sm text-slate-500">Nessun prodotto trovato</p>}
        </div>
      )}

      {aperto && (
        <FrequenzaDialog prodotto={aperto} frequenza={mappa[aperto.id]} stores={stores}
          onClose={() => setAperto(null)} onSave={(d) => salva.mutate(d)} saving={salva.isPending} />
      )}
    </NeumorphicCard>
  );
}