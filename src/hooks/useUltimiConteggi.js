import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { giornoInventario, regolaPerStore } from '@/lib/frequenzaInventario';

// Ultimo giorno in cui ogni prodotto non giornaliero è stato contato nel locale: {prodotto_id: 'YYYY-MM-DD'}
// Ritorna null finché non è caricato
export default function useUltimiConteggi(entita, storeId, frequenze) {
  const ids = frequenze
    .filter((f) => {
      const tipo = regolaPerStore(f, storeId)?.tipo;
      return tipo && tipo !== 'giornaliera';
    })
    .map((f) => f.prodotto_id)
    .sort();

  const { data = null } = useQuery({
    queryKey: ['ultimi-conteggi', entita, storeId, ids],
    enabled: !!storeId,
    queryFn: async () => {
      if (ids.length === 0) return {};
      const da = new Date(Date.now() - 33 * 86400000).toISOString();
      const righe = await base44.entities[entita].filter(
        { store_id: storeId, prodotto_id: { $in: ids }, data_rilevazione: { $gte: da } },
        '-data_rilevazione',
        2000
      );
      const ultimi = {};
      righe.forEach((r) => {
        if (!ultimi[r.prodotto_id]) ultimi[r.prodotto_id] = giornoInventario(r.data_rilevazione);
      });
      return ultimi;
    },
  });

  return data;
}