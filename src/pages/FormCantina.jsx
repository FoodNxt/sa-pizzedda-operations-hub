import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  ClipboardList,
  Save,
  AlertTriangle,
  CheckCircle,
  Store,
  User,
  Package,
  TrendingDown
} from 'lucide-react';
import NeumorphicCard from "../components/neumorphic/NeumorphicCard";
import NeumorphicButton from "../components/neumorphic/NeumorphicButton";
import BannerInventario2 from "@/components/inventario2/BannerInventario2";
import { filtraPerFrequenza } from "@/lib/frequenzaInventario";
import useUltimiConteggi from "@/hooks/useUltimiConteggi";

export default function FormCantina() {
  const navigate = useNavigate();
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const redirectTo = urlParams.get('redirect');
  const turnoId = urlParams.get('turno_id');
  const attivitaNome = urlParams.get('attivita');
  const preselectedStoreId = urlParams.get('store_id');
  
  const [selectedStore, setSelectedStore] = useState('');
  const [quantities, setQuantities] = useState({});
  const [notes, setNotes] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await base44.auth.me();
        setCurrentUser(user);
        
        // Preselezione store da URL parameter
        if (preselectedStoreId) {
          setSelectedStore(preselectedStoreId);
        }
      } catch (error) {
        console.error('Error fetching user:', error);
      }
    };
    fetchUser();
  }, [preselectedStoreId]);

  const { data: stores = [] } = useQuery({
    queryKey: ['stores'],
    queryFn: () => base44.entities.Store.list(),
  });

  const { data: allCantinaProducts = [], isLoading: productsLoading } = useQuery({
    queryKey: ['materie-prime-cantina'],
    queryFn: async () => {
      const allProducts = await base44.entities.MateriePrime.filter({ attivo: true });
      return allProducts.filter(p => p.posizione === 'cantina');
    },
  });

  const { data: frequenze = [] } = useQuery({
    queryKey: ['frequenze-inventario'],
    queryFn: () => base44.entities.FrequenzaInventario.list(),
  });

  const ultimiConteggi = useUltimiConteggi('RilevazioneInventarioCantina', selectedStore, frequenze);

  // Filter cantina products by in_uso_per_store for selected store
  const products = React.useMemo(() => {
    if (!selectedStore) return allCantinaProducts;
    return filtraPerFrequenza(allCantinaProducts.filter(p => {
      if (p.in_uso_per_store && Object.keys(p.in_uso_per_store).length > 0) {
        if (p.in_uso_per_store[selectedStore] !== true) return false;
      } else {
        if (p.in_uso === false) return false;
      }
      if (p.assigned_stores && p.assigned_stores.length > 0) {
        return p.assigned_stores.includes(selectedStore);
      }
      return true;
    }), frequenze, selectedStore, ultimiConteggi);
  }, [allCantinaProducts, selectedStore, frequenze, ultimiConteggi]);

  const handleQuantityChange = (productId, value) => {
    setQuantities(prev => ({
      ...prev,
      [productId]: value
    }));
  };

  const handleNoteChange = (productId, value) => {
    setNotes(prev => ({
      ...prev,
      [productId]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedStore) {
      alert('Seleziona un locale');
      return;
    }

    if (Object.keys(quantities).length === 0) {
      alert('Inserisci almeno una quantità');
      return;
    }

    setSaving(true);
    setSaveSuccess(false);

    try {
      const store = stores.find(s => s.id === selectedStore);
      const now = new Date().toISOString();
      
      const rilevazioni = Object.entries(quantities)
        .filter(([_, qty]) => qty !== '' && qty !== null && qty !== undefined)
        .map(([productId, qty]) => {
          const product = products.find(p => p.id === productId);
          const quantitaRilevata = parseFloat(qty);
          
          return {
            store_name: store.name,
            store_id: store.id,
            data_rilevazione: now,
            rilevato_da: currentUser?.nome_cognome || currentUser?.full_name || currentUser?.email || 'N/A',
            prodotto_id: productId,
            nome_prodotto: product.nome_prodotto,
            quantita_rilevata: quantitaRilevata,
            unita_misura: product.unita_misura,
            quantita_minima: product.quantita_minima,
            sotto_minimo: quantitaRilevata < product.quantita_minima,
            note: notes[productId] || ''
          };
        });

      await base44.entities.RilevazioneInventarioCantina.bulkCreate(rilevazioni);

      setSaveSuccess(true);
      
      queryClient.invalidateQueries({ queryKey: ['rilevazioni-inventario-cantina'] });

      // Segna attività come completata se viene da un turno
      if (turnoId && attivitaNome) {
        try {
          const store = stores.find(s => s.id === selectedStore);
          await base44.entities.AttivitaCompletata.create({
            dipendente_id: currentUser.id,
            dipendente_nome: currentUser.nome_cognome || currentUser.full_name,
            turno_id: turnoId,
            turno_data: new Date().toISOString().split('T')[0],
            store_id: store.id,
            attivita_nome: decodeURIComponent(attivitaNome),
            form_page: 'FormCantina',
            completato_at: new Date().toISOString()
          });
        } catch (error) {
          console.error('Error marking activity as completed:', error);
        }
      }

      // Redirect dopo un breve delay
      setTimeout(() => {
        if (redirectTo) {
          navigate(createPageUrl(redirectTo));
        } else {
          setSaveSuccess(false);
          setQuantities({});
          setNotes({});
        }
      }, 1500);
    } catch (error) {
      console.error('Error saving inventory:', error);
      alert('Errore durante il salvataggio: ' + error.message);
    }

    setSaving(false);
  };

  const productsByCategory = products.reduce((acc, product) => {
    const cat = product.categoria || 'altro';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(product);
    return acc;
  }, {});

  const categoriaLabels = {
    ingredienti: 'Ingredienti Base',
    condimenti: 'Condimenti',
    verdure: 'Verdure e Salse',
    latticini: 'Latticini',
    dolci: 'Dolci',
    bevande: 'Bevande',
    pulizia: 'Pulizia',
    altro: 'Altro'
  };

  const getTotalProducts = () => products.length;
  const getCompletedProducts = () => 
    Object.values(quantities).filter(q => q !== '' && q !== null && q !== undefined).length;
  const getSottoMinimo = () => 
    Object.entries(quantities)
      .filter(([productId, qty]) => {
        const product = products.find(p => p.id === productId);
        return product && parseFloat(qty) < product.quantita_minima;
      }).length;

  if (products.length === 0 && !productsLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-[#6b6b6b] mb-2">Form Cantina</h1>
          <p className="text-[#9b9b9b]">Compila il questionario per registrare le giacenze in cantina</p>
        </div>

        <NeumorphicCard className="p-12 text-center border-2 border-yellow-300">
          <AlertTriangle className="w-16 h-16 text-yellow-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[#6b6b6b] mb-2">Nessun Prodotto in Cantina</h2>
          <p className="text-[#9b9b9b] mb-4">
            Prima di compilare l'inventario cantina, devi configurare i prodotti nella sezione "Quantità Minime" e selezionare "Cantina" come posizione
          </p>
        </NeumorphicCard>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="mb-4">
        <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-slate-700 to-slate-900 bg-clip-text text-transparent mb-1">
          Form Cantina
        </h1>
        <p className="text-sm text-slate-500">Compila il questionario per registrare le giacenze in cantina</p>
      </div>

      <BannerInventario2 storeId={selectedStore} pagina="FormInventario2" pulsante="Apri Inventario 2.0" />

      {saveSuccess && (
        <NeumorphicCard className="p-4 bg-green-50 border-2 border-green-400">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <p className="text-sm text-green-800 font-medium">
              Rilevazione cantina salvata con successo! ✅
            </p>
          </div>
        </NeumorphicCard>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <NeumorphicCard className="p-4 lg:p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Informazioni</h2>
          
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                <Store className="w-4 h-4" />
                Locale <span className="text-red-600">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {stores
                  .filter(store => store.status === 'active')
                  .filter(store => {
                    if (currentUser?.user_type === 'admin' || currentUser?.user_type === 'manager') return true;
                    // I dipendenti possono sempre vedere tutti i locali
                    return true;
                  })
                  .map(store => (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() => setSelectedStore(store.id)}
                      className={`px-4 py-3 rounded-xl font-medium transition-all ${
                        selectedStore === store.id
                          ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                          : 'neumorphic-flat text-slate-700 hover:shadow-md'
                      }`}
                    >
                      {store.name}
                    </button>
                  ))
                }
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                <User className="w-4 h-4" />
                Compilato da
              </label>
              <div className="neumorphic-pressed px-4 py-3 rounded-xl">
                <p className="text-slate-700">
                  {currentUser?.nome_cognome || currentUser?.full_name || currentUser?.email || 'Caricamento...'}
                </p>
              </div>
            </div>
          </div>
        </NeumorphicCard>

        {Object.entries(productsByCategory).map(([categoria, categoryProducts]) => (
          <NeumorphicCard key={categoria} className="p-4 lg:p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">
              {categoriaLabels[categoria] || categoria}
            </h2>

            <div className="grid grid-cols-1 gap-3">
              {categoryProducts.map((product) => {
                const currentQty = parseFloat(quantities[product.id]);
                const isUnderMinimum = !isNaN(currentQty) && currentQty < product.quantita_minima;
                
                return (
                  <div 
                    key={product.id} 
                    className={`neumorphic-pressed p-3 rounded-xl ${
                      isUnderMinimum ? 'border-2 border-red-300 bg-red-50' : ''
                    }`}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-bold text-slate-800 text-base">{product.nome_interno || product.nome_prodotto}</h3>
                          <p className="text-sm text-slate-500">
                            Min: {product.quantita_minima} {product.unita_misura}
                          </p>
                        </div>
                        {isUnderMinimum && (
                          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
                        )}
                      </div>

                      <div>
                        <label className="text-sm font-medium text-slate-700 mb-2 block">
                          Quantità ({product.unita_misura})
                        </label>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          value={quantities[product.id] || ''}
                          onChange={(e) => handleQuantityChange(product.id, e.target.value)}
                          placeholder="0"
                          className={`w-full neumorphic-pressed px-4 py-4 rounded-xl outline-none text-xl font-bold text-center ${
                            isUnderMinimum ? 'text-red-600' : 'text-slate-700'
                          }`}
                        />
                        {isUnderMinimum && (
                          <p className="text-xs text-red-600 mt-2 font-medium text-center">
                            ⚠️ Sotto il minimo di {product.quantita_minima}
                          </p>
                        )}
                      </div>

                      <div className="lg:hidden">
                        <label className="text-sm font-medium text-slate-700 mb-2 block">
                          Note (opzionale)
                        </label>
                        <input
                          type="text"
                          value={notes[product.id] || ''}
                          onChange={(e) => handleNoteChange(product.id, e.target.value)}
                          placeholder="es. Da ordinare..."
                          className="w-full neumorphic-pressed px-4 py-3 rounded-xl text-slate-700 outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </NeumorphicCard>
        ))}

        <NeumorphicCard className="p-4 lg:p-6">
          {(() => {
            const compiled = Object.keys(quantities).filter(k => quantities[k] !== '' && quantities[k] !== null).length;
            const total = products.length;
            const missing = total - compiled;
            
            if (missing > 0) {
              return (
                <div className="neumorphic-pressed p-4 rounded-xl mb-4 bg-orange-50 border-2 border-orange-300">
                  <p className="text-sm text-orange-800 font-bold text-center">
                    ⚠️ Mancano {missing} prodotti ({compiled}/{total})
                  </p>
                </div>
              );
            }
          })()}
          
          <NeumorphicButton
            type="submit"
            variant="primary"
            className="w-full py-3 lg:py-4 text-base lg:text-lg font-bold flex items-center justify-center gap-3"
            disabled={saving || !selectedStore}
          >
            {saving ? (
              <>
                <div className="w-5 h-5 lg:w-6 lg:h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Salvataggio...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 lg:w-6 lg:h-6" />
                Salva Rilevazione Cantina
              </>
            )}
          </NeumorphicButton>

          {getSottoMinimo() > 0 && (
            <div className="neumorphic-pressed p-4 rounded-xl mt-4 bg-yellow-50">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-yellow-800">
                  <p className="font-bold mb-1">Attenzione!</p>
                  <p>
                    Hai {getSottoMinimo()} prodotti sotto la quantità minima in cantina. 
                    Considera di effettuare un ordine al più presto.
                  </p>
                </div>
              </div>
            </div>
          )}
        </NeumorphicCard>
      </form>
    </div>
  );
}