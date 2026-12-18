import { useMemo } from 'react';
import { GIORNI_SETTIMANA, giornoInventario, giornoPiu, filtraPerFrequenza, prodottiNelForm } from '@/lib/frequenzaInventario';

// Voci previste nel form di ogni locale nei prossimi 7 giorni
export default function RiepilogoVociSettimana({ catalogo, stores, frequenze }) {
  const giorni = useMemo(() => {
    const oggi = giornoInventario();
    return Array.from({ length: 7 }, (_, i) => {
      const g = giornoPiu(oggi, i);
      const dow = new Date(`${g}T00:00:00Z`).getUTCDay();
      return { giorno: g, label: `${GIORNI_SETTIMANA.find((x) => x.value === dow).label} ${Number(g.slice(8))}` };
    });
  }, []);

  const righe = useMemo(() => {
    if (!catalogo) return [];
    return stores.map((s) => {
      const { negozio, cantina, semilavorati } = prodottiNelForm(catalogo.mp, catalogo.ricette, s.id);
      const form = [...negozio, ...semilavorati];
      return {
        store: s,
        conteggi: giorni.map((g) => ({
          negozio: filtraPerFrequenza(form, frequenze, s.id, null, g.giorno).length,
          cantina: filtraPerFrequenza(cantina, frequenze, s.id, null, g.giorno).length,
        })),
      };
    });
  }, [catalogo, stores, frequenze, giorni]);

  if (righe.length === 0) return null;

  return (
    <div className="px-5 py-4 border-b border-slate-100">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">Voci da contare nei prossimi 7 giorni</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="text-left">Locale</th>
              {giorni.map((g, i) => (
                <th key={g.giorno} className={`text-center whitespace-nowrap ${i === 0 ? 'text-blue-600' : ''}`}>{g.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {righe.map((r) => (
              <tr key={r.store.id}>
                <td className="font-medium text-slate-800 whitespace-nowrap">{r.store.name}</td>
                {r.conteggi.map((c, i) => (
                  <td key={i} className="text-center">
                    <span className="font-bold text-slate-800">{c.negozio}</span>
                    {c.cantina > 0 && <span className="block text-xs text-slate-500">+{c.cantina} cantina</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 mt-2">Senza contare i prodotti saltati nei giorni precedenti, che si aggiungono finché non vengono contati.</p>
    </div>
  );
}