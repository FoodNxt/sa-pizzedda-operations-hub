import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Package, X } from 'lucide-react';
import OrdineCard from "../components/ordini/OrdineCard";
import RicezioneOrdine from "../components/ordini/RicezioneOrdine";
import NeumorphicCard from "../components/neumorphic/NeumorphicCard";
import PageHeader from "../components/dipendente/PageHeader";
import NeumorphicButton from "../components/neumorphic/NeumorphicButton";
import { format, parseISO } from 'date-fns';
import { it } from 'date-fns/locale';
import ProtectedPage from "../components/ProtectedPage";

export default function Ordini() {
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [receivedQuantities, setReceivedQuantities] = useState({});
  const [confirmedProducts, setConfirmedProducts] = useState({});
  const [ddtPhotos, setDdtPhotos] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(null);
  const [expandedStores, setExpandedStores] = useState({});
  const [showCreateMultiStoreOrder, setShowCreateMultiStoreOrder] = useState(false);
  const [selectedFornitore, setSelectedFornitore] = useState(null);
  const [destinationStore, setDestinationStore] = useState(null);
  const [selectedStoresForConsolidation, setSelectedStoresForConsolidation] = useState({});

  const openConsolidationModal = (fornitore) => {
    setSelectedFornitore(fornitore);
    setDestinationStore(null);
    setSelectedStoresForConsolidation({});
    setShowCreateMultiStoreOrder(true);
  };
  const queryClient = useQueryClient();

  const { data: materiePrime = [] } = useQuery({
    queryKey: ['materie-prime'],
    queryFn: () => base44.entities.MateriePrime.list()
  });

  const { data: currentUser, isLoading: isLoadingUser } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me()
  });

  const { data: stores = [] } = useQuery({
    queryKey: ['stores'],
    queryFn: () => base44.entities.Store.list()
  });

  const { data: ordiniInviati = [] } = useQuery({
    queryKey: ['ordini-inviati'],
    queryFn: () => base44.entities.OrdineFornitore.filter({ status: 'inviato' })
  });

  const completeOrderMutation = useMutation({
    mutationFn: ({ orderId, data }) => base44.entities.OrdineFornitore.update(orderId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ordini-inviati'] });
      setSelectedOrder(null);
      setReceivedQuantities({});
      alert('✅ Ordine completato!');
    }
  });

  const createMultiStoreOrderMutation = useMutation({
    mutationFn: async (data) => base44.entities.OrdineFornitore.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ordini-inviati'] });
      setShowCreateMultiStoreOrder(false);
      setSelectedFornitore(null);
      setDestinationStore(null);
      setSelectedStoresForConsolidation({});
      alert('✅ Ordine creato e inviato!');
    }
  });

  // Get list of fornitori from orders
  const fornitori = useMemo(() => {
    const fornitoriSet = new Set(ordiniInviati.map(o => o.fornitore).filter(Boolean));
    return Array.from(fornitoriSet).sort();
  }, [ordiniInviati]);

  // Get orders for selected fornitore
  const ordersForSelectedFornitore = useMemo(() => {
    if (!selectedFornitore) return [];
    return ordiniInviati.filter(o => o.fornitore === selectedFornitore);
  }, [selectedFornitore, ordiniInviati]);

  // Get consolidated products from selected stores
  const consolidatedProducts = useMemo(() => {
    const productsMap = new Map();
    
    ordersForSelectedFornitore.forEach(order => {
      if (selectedStoresForConsolidation[order.store_id]) {
        order.prodotti?.forEach(prod => {
          const key = prod.prodotto_id;
          if (productsMap.has(key)) {
            productsMap.get(key).quantita_ordinata += prod.quantita_ordinata;
          } else {
            productsMap.set(key, { ...prod, quantita_ordinata: prod.quantita_ordinata });
          }
        });
      }
    });
    
    return Array.from(productsMap.values());
  }, [selectedFornitore, selectedStoresForConsolidation, ordersForSelectedFornitore]);

  // Filter orders by user's assigned stores
  const myOrders = useMemo(() => {
    if (!currentUser) return [];

    // Admin e manager vedono tutti gli ordini
    if (currentUser.user_type === 'admin' || currentUser.user_type === 'manager') {
      return ordiniInviati;
    }

    // Dipendenti vedono ordini dei loro locali assegnati
    const assignedStores = currentUser.assigned_stores || [];

    if (assignedStores.length === 0) return [];

    return ordiniInviati.filter((order) =>
    assignedStores.includes(order.store_id)
    );
  }, [ordiniInviati, currentUser]);

  // Group orders by store (for dipendente view)
  const ordiniPerStore = useMemo(() => {
    if (!currentUser || currentUser.user_type === 'admin' || currentUser.user_type === 'manager') {
      return null;
    }

    const grouped = {};
    myOrders.forEach((ordine) => {
      if (!grouped[ordine.store_id]) {
        grouped[ordine.store_id] = {
          store_id: ordine.store_id,
          store_name: ordine.store_name,
          ordini: []
        };
      }
      grouped[ordine.store_id].ordini.push(ordine);
    });

    return Object.values(grouped).sort((a, b) => a.store_name.localeCompare(b.store_name));
  }, [myOrders, currentUser]);

  const openOrderDetail = (order) => {
    setSelectedOrder(order);
    const initialQuantities = {};
    const initialConfirmed = {};
    order.prodotti.forEach((prod) => {
      initialQuantities[prod.prodotto_id] = prod.quantita_ordinata;
      initialConfirmed[prod.prodotto_id] = false;
    });
    setReceivedQuantities(initialQuantities);
    setConfirmedProducts(initialConfirmed);
    setDdtPhotos([]);
  };

  const handlePhotoUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploadingPhoto(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        uploadedUrls.push(file_url);
      }
      setDdtPhotos((prev) => [...prev, ...uploadedUrls]);
    } catch (error) {
      alert('Errore nel caricamento delle foto: ' + error.message);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const removePhoto = (index) => {
    setDdtPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCompleteOrder = async () => {
    if (!selectedOrder) return;

    // Check if all quantities match
    const allMatch = selectedOrder.prodotti.every((prod) =>
    receivedQuantities[prod.prodotto_id] === prod.quantita_ordinata
    );

    if (!allMatch) {
      alert('ATTENZIONE: Le quantità ricevute non corrispondono a quelle ordinate.');
    }

    const updatedProdotti = selectedOrder.prodotti.map((prod) => ({
      ...prod,
      quantita_ricevuta: receivedQuantities[prod.prodotto_id] || 0
    }));

    await completeOrderMutation.mutateAsync({
      orderId: selectedOrder.id,
      data: {
        status: 'completato',
        data_completamento: new Date().toISOString(),
        completato_da: currentUser.email,
        prodotti: updatedProdotti,
        foto_ddt: ddtPhotos
      }
    });
  };

  const allProductsConfirmed = selectedOrder ?
  selectedOrder.prodotti.
  filter((p) => p.quantita_ordinata > 0).
  every((prod) => confirmedProducts[prod.prodotto_id]) :
  false;

  const speakProductName = async (productName) => {
    if (!productName) return;

    setPlayingAudio(productName);
    try {
      // Use Web Speech API
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(productName);
        utterance.lang = 'it-IT';
        utterance.rate = 0.9;
        utterance.onend = () => setPlayingAudio(null);
        window.speechSynthesis.speak(utterance);
      }
    } catch (error) {
      console.error('Error speaking:', error);
      setPlayingAudio(null);
    }
  };

  const handleCreateConsolidatedOrder = async () => {
    if (!selectedFornitore || !destinationStore || consolidatedProducts.length === 0) {
      alert('Seleziona almeno un negozio e un negozio di destinazione');
      return;
    }

    const destinationStoreObj = stores.find(s => s.id === destinationStore);
    const sourceStores = ordersForSelectedFornitore
      .filter(o => selectedStoresForConsolidation[o.store_id])
      .map(o => o.store_name);

    await createMultiStoreOrderMutation.mutateAsync({
      store_id: destinationStore,
      store_name: destinationStoreObj?.name || 'N/A',
      fornitore: selectedFornitore,
      status: 'inviato',
      data_invio: new Date().toISOString(),
      prodotti: consolidatedProducts,
      data_creazione: new Date().toISOString(),
      creato_da: currentUser?.email || 'N/A',
      note_consolidamento: `Ordine consolidato da: ${sourceStores.join(', ')}`
    });
  };

  return (
    <ProtectedPage pageName="Ordini">
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex items-start justify-between gap-3">
          <PageHeader title="Ordini" subtitle="Gestisci gli ordini inviati ai fornitori" />
          {!isLoadingUser && currentUser && (currentUser.user_type === 'admin' || currentUser.user_type === 'manager') && (
            <NeumorphicButton 
              onClick={() => setShowCreateMultiStoreOrder(true)}
              variant="primary"
              className="flex items-center gap-2"
            >
              <Package className="w-4 h-4" />
              Nuovo Ordine Multi-Store
            </NeumorphicButton>
          )}
        </div>

        <div className="flex items-center gap-3 p-4 bg-white rounded-3xl border border-slate-200 shadow-[0_8px_24px_rgba(40,50,110,0.08)]">
          <div className="w-12 h-12 shrink-0 rounded-2xl bg-blue-50 flex items-center justify-center">
            <Package className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900 leading-none tabular-nums">{myOrders.length}</div>
            <div className="text-sm text-slate-500 mt-1">Ordini in attesa</div>
          </div>
        </div>

        {myOrders.length === 0 ?
        <NeumorphicCard className="p-10 text-center">
            <Package className="w-14 h-14 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900 mb-1">Nessun ordine in attesa</h3>
            <p className="text-sm text-slate-500">Non ci sono ordini da gestire per i tuoi locali</p>
          </NeumorphicCard> :
        ordiniPerStore ? (
        /* Vista dipendente - raggruppata per store */
        <div className="space-y-5">
            {ordiniPerStore.map((storeGroup) =>
          <section key={storeGroup.store_id} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">{storeGroup.store_name}</h2>
                  <span className="text-xs text-slate-400">{storeGroup.ordini.length} in attesa</span>
                </div>
                {storeGroup.ordini.map((ordine) =>
              <OrdineCard key={ordine.id} ordine={ordine} title={ordine.fornitore} materiePrime={materiePrime} onOpen={openOrderDetail} />
              )}
              </section>
          )}
          </div>) : (

        /* Vista admin/manager - raggruppata per fornitore */
        <div className="space-y-4">
          {fornitori.map((fornitore) => {
            const ordiniFornitore = myOrders.filter(o => o.fornitore === fornitore);
            return (
              <NeumorphicCard key={fornitore} className="p-4">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-slate-900 truncate">{fornitore}</h2>
                    <p className="text-sm text-slate-500">{ordiniFornitore.length} ordini in attesa</p>
                  </div>
                  {ordiniFornitore.length > 1 && (
                    <NeumorphicButton 
                      onClick={() => openConsolidationModal(fornitore)}
                      variant="primary"
                      className="flex items-center gap-2 text-sm shrink-0"
                    >
                      <Package className="w-4 h-4" />
                      Consolida
                    </NeumorphicButton>
                  )}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {ordiniFornitore.map((ordine) =>
                    <OrdineCard key={ordine.id} ordine={ordine} title={ordine.store_name} materiePrime={materiePrime} onOpen={openOrderDetail} />
                  )}
                </div>
              </NeumorphicCard>
            );
          })}
        </div>
        ) 
        }

        {/* Create Consolidated Order Modal */}
        {showCreateMultiStoreOrder &&
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <NeumorphicCard className="max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-slate-900">Ordine Consolidato Multi-Store</h2>
                <button onClick={() => {
                  setShowCreateMultiStoreOrder(false);
                  setSelectedFornitore(null);
                  setDestinationStore(null);
                  setSelectedStoresForConsolidation({});
                }} className="nav-button p-2 rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Step 1: Selezione Fornitore */}
                <div>
                  <label className="text-sm font-medium text-slate-900 mb-2 block font-bold">1. Scegli Fornitore</label>
                  <select
                    value={selectedFornitore || ''}
                    onChange={(e) => {
                      setSelectedFornitore(e.target.value || null);
                      setSelectedStoresForConsolidation({});
                      setDestinationStore(null);
                    }}
                    className="w-full neumorphic-pressed px-3 py-2 rounded-xl text-slate-900 outline-none"
                  >
                    <option value="">-- Seleziona Fornitore --</option>
                    {fornitori.map(f => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>

                {/* Step 2: Selezione Negozi */}
                {selectedFornitore && ordersForSelectedFornitore.length > 0 && (
                  <div>
                    <label className="text-sm font-medium text-slate-900 mb-2 block font-bold">2. Seleziona Negozi da Consolidare</label>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {ordersForSelectedFornitore.map(order => (
                        <div key={order.id} className="neumorphic-pressed p-3 rounded-xl flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={!!selectedStoresForConsolidation[order.store_id]}
                            onChange={(e) => setSelectedStoresForConsolidation({
                              ...selectedStoresForConsolidation,
                              [order.store_id]: e.target.checked
                            })}
                            className="w-5 h-5 mt-0.5"
                          />
                          <div className="flex-1">
                            <p className="font-medium text-slate-900">{order.store_name}</p>
                            <p className="text-xs text-slate-500">{order.prodotti.length} prodotti • {format(parseISO(order.data_invio), 'dd/MM', { locale: it })}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 3: Riepilogo Prodotti Consolidati */}
                {consolidatedProducts.length > 0 && (
                  <div>
                    <label className="text-sm font-medium text-slate-900 mb-2 block font-bold">3. Prodotti Consolidati ({consolidatedProducts.length})</label>
                    <div className="bg-blue-50 rounded-xl p-4 space-y-2 max-h-48 overflow-y-auto">
                      {consolidatedProducts.map(prod => (
                        <div key={prod.prodotto_id} className="flex items-center justify-between text-sm">
                          <span className="text-slate-900 font-medium">{prod.nome_prodotto}</span>
                          <span className="text-blue-600 font-bold">{prod.quantita_ordinata} {prod.unita_misura}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 4: Selezione Negozio Destinazione */}
                {consolidatedProducts.length > 0 && (
                  <div>
                    <label className="text-sm font-medium text-slate-900 mb-2 block font-bold">4. Negozio Destinazione</label>
                    <select
                      value={destinationStore || ''}
                      onChange={(e) => setDestinationStore(e.target.value || null)}
                      className="w-full neumorphic-pressed px-3 py-2 rounded-xl text-slate-900 outline-none"
                    >
                      <option value="">-- Scegli dove consegnare --</option>
                      {stores.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex gap-3 mt-6">
                <NeumorphicButton onClick={() => {
                  setShowCreateMultiStoreOrder(false);
                  setSelectedFornitore(null);
                  setDestinationStore(null);
                  setSelectedStoresForConsolidation({});
                }} className="flex-1">
                  Annulla
                </NeumorphicButton>
                <NeumorphicButton
                  onClick={handleCreateConsolidatedOrder}
                  variant="primary"
                  disabled={consolidatedProducts.length === 0 || !destinationStore}
                  className="flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Crea Ordine Consolidato
                </NeumorphicButton>
              </div>
            </NeumorphicCard>
          </div>
        }

        {selectedOrder &&
        <RicezioneOrdine
          ordine={selectedOrder}
          materiePrime={materiePrime}
          quantita={receivedQuantities}
          confermati={confirmedProducts}
          onQuantita={(id, v) => setReceivedQuantities((prev) => ({ ...prev, [id]: v }))}
          onConferma={(id, v) => setConfirmedProducts((prev) => ({ ...prev, [id]: v }))}
          foto={ddtPhotos}
          caricandoFoto={uploadingPhoto}
          onFoto={handlePhotoUpload}
          onRimuoviFoto={removePhoto}
          onAscolta={speakProductName}
          inAscolto={playingAudio}
          inCorso={completeOrderMutation.isPending}
          onChiudi={() => setSelectedOrder(null)}
          onCompleta={handleCompleteOrder} />
        }
      </div>
    </ProtectedPage>);

}