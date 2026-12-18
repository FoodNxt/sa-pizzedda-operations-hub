import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  CheckCircle,
  X,
  Download,
  AlertTriangle,
  DollarSign } from
'lucide-react';
import DocRiga, { AZIONE } from "../components/documenti/DocRiga";
import DocVuoto from "../components/documenti/DocVuoto";
import NeumorphicCard from "../components/neumorphic/NeumorphicCard";
import PageHeader from "../components/dipendente/PageHeader";
import SegmentedTabs from "../components/dipendente/SegmentedTabs";
import AltriDocumentiDipendente from "../components/documenti/AltriDocumentiDipendente";
import ComodatoDivisaDipendente from "../components/documenti/ComodatoDivisaDipendente";
import { isValid } from 'date-fns';

export default function ContrattiDipendente() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('contratti');
  const [viewingContract, setViewingContract] = useState(null);
  const [viewingLetter, setViewingLetter] = useState(null);
  const [signatureName, setSignatureName] = useState('');

  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      const user = await base44.auth.me();
      setCurrentUser(user);
      setSignatureName(user.nome_cognome || user.full_name || '');
    };
    fetchUser();
  }, []);

  const { data: contratti = [], isLoading } = useQuery({
    queryKey: ['miei-contratti', currentUser?.id],
    queryFn: () => currentUser ? base44.entities.Contratto.filter({ user_id: currentUser.id }) : [],
    enabled: !!currentUser
  });

  const { data: lettere = [] } = useQuery({
    queryKey: ['mie-lettere', currentUser?.id],
    queryFn: () => currentUser ? base44.entities.LetteraRichiamo.filter({ user_id: currentUser.id }) : [],
    enabled: !!currentUser
  });



  const signContractMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Contratto.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['miei-contratti'] });
      setViewingContract(null);
      setSignatureName(currentUser?.nome_cognome || currentUser?.full_name || '');
      alert('Contratto firmato con successo!');
    },
    onError: (error) => {
      console.error('Error signing contract:', error);
      alert('Errore durante la firma del contratto');
    }
  });

  const signLetterMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.LetteraRichiamo.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mie-lettere'] });
      setViewingLetter(null);
      setSignatureName(currentUser?.nome_cognome || currentUser?.full_name || '');
      alert('Lettera firmata con successo!');
    }
  });



  const safeFormatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (!isValid(date)) return 'N/A';
      return date.toLocaleDateString('it-IT');
    } catch (e) {
      return 'N/A';
    }
  };

  const safeFormatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      if (!isValid(date)) return 'N/A';
      return date.toLocaleString('it-IT');
    } catch (e) {
      return 'N/A';
    }
  };

  const handleSign = async () => {
    if (!signatureName.trim()) {
      alert('Inserisci il tuo nome e cognome per firmare');
      return;
    }

    if (!confirm('Confermando, dichiari di aver letto e accettato tutte le condizioni del contratto. Vuoi procedere con la firma?')) {
      return;
    }

    try {
      // Firma il contratto
      await signContractMutation.mutateAsync({
        id: viewingContract.id,
        data: {
          ...viewingContract,
          status: 'firmato',
          data_firma: new Date().toISOString(),
          firma_dipendente: signatureName.trim()
        }
      });

      // Genera il PDF e salvalo su Drive
      try {
        const pdfResponse = await base44.functions.invoke('generateContrattoPDF', {
          contenuto: viewingContract.contenuto_contratto,
          nome_cognome: viewingContract.nome_cognome,
          status: 'firmato',
          firma_dipendente: signatureName.trim(),
          data_firma: new Date().toISOString(),
          contratto_id: viewingContract.id
        });

        // Salva su Google Drive
        await base44.functions.invoke('saveContractToDrive', {
          contratto_id: viewingContract.id,
          pdf_base64: pdfResponse.data.pdf_base64,
          nome_cognome: viewingContract.nome_cognome
        });
      } catch (driveError) {
        console.error('Error saving to Drive:', driveError);
        // Non bloccare il processo di firma se il salvataggio su Drive fallisce
      }
    } catch (error) {
      console.error('Error signing contract:', error);
      alert('Errore durante la firma del contratto');
    }
  };

  const handleSignLetter = async () => {
    if (!signatureName.trim()) {
      alert('Inserisci il tuo nome e cognome per firmare');
      return;
    }

    if (!confirm('Confermando, dichiari di aver preso visione della lettera. Vuoi procedere con la firma?')) {
      return;
    }

    await signLetterMutation.mutateAsync({
      id: viewingLetter.id,
      data: {
        status: 'firmata',
        data_firma: new Date().toISOString(),
        firma_dipendente: signatureName.trim()
      }
    });
  };



  const userContracts = contratti;
  const toSignContracts = contratti.filter((c) => c.status === 'inviato');
  const signedContracts = contratti.filter((c) => c.status === 'firmato');

  // Lettere di richiamo e chiusura procedura
  const chiusureProcedura = lettere.filter((l) => l.tipo_lettera === 'chiusura_procedura');
  const lettereRichiamo = lettere.filter((l) => l.tipo_lettera === 'lettera_richiamo');

  // Separare da firmare e firmate per entrambe le tipologie
  const lettereRichiamoDaFirmare = lettereRichiamo.filter((l) => l.status === 'inviata' || l.status === 'visualizzata');
  const lettereRichiamoFirmate = lettereRichiamo.filter((l) => l.status === 'firmata');

  const chiusureProceduraDaFirmare = chiusureProcedura.filter((l) => l.status === 'inviata' || l.status === 'visualizzata');
  const chiusureProceduraFirmate = chiusureProcedura.filter((l) => l.status === 'firmata');

  const lettereDaFirmare = lettere.filter((l) => l.status === 'inviata' || l.status === 'visualizzata');
  const lettereFirmate = lettere.filter((l) => l.status === 'firmata');



  const { data: bustePaga = [] } = useQuery({
    queryKey: ['buste-paga'],
    queryFn: () => base44.entities.BustaPaga.list('-created_date'),
    enabled: !!currentUser
  });

  const mieBustePaga = bustePaga.
  filter((b) => b.status === 'completed' && b.pdf_splits?.some((s) => s.user_id === currentUser?.id)).
  map((b) => {
    const mioSplit = b.pdf_splits.find((s) => s.user_id === currentUser.id);
    return {
      ...b,
      mio_pdf_url: mioSplit?.pdf_url,
      page_number: mioSplit?.page_number
    };
  });

  const { data: altriDocs = [] } = useQuery({
    queryKey: ['miei-altri-documenti', currentUser?.id],
    queryFn: () => base44.entities.AltroDocumento.filter({ user_id: currentUser.id }),
    enabled: !!currentUser
  });
  const altriDaFirmare = altriDocs.filter(d => d.richiede_firma && d.status !== 'firmato');

  const { data: comodati = [] } = useQuery({
    queryKey: ['miei-comodati', currentUser?.id],
    queryFn: () => base44.entities.ComodatoDivisa.filter({ user_id: currentUser.id }),
    enabled: !!currentUser
  });
  const comodatiDaFirmare = comodati.filter(c => c.status === 'inviato');

  const nomeFirma = currentUser?.nome_cognome || currentUser?.full_name || '';

  const openLetter = async (lettera) => {
    if (lettera.status !== 'firmata' && !lettera.data_visualizzazione) {
      await base44.entities.LetteraRichiamo.update(lettera.id, {
        data_visualizzazione: new Date().toISOString(),
        status: 'visualizzata'
      });
      queryClient.invalidateQueries({ queryKey: ['mie-lettere'] });
    }
    setViewingLetter(lettera);
    setSignatureName(nomeFirma);
  };

  const scaricaContratto = (contract) => {
    const blob = new Blob([contract.contenuto_contratto || ''], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${contract.template_nome || 'Contratto'}_firmato.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  };

  const titoloLettera = (l) => l.tipo_lettera === 'chiusura_procedura' ? 'Chiusura procedura' : l.template_nome || 'Lettera di richiamo';

  const tabs = [
  { id: 'contratti', label: 'Contratti', icon: FileText, count: toSignContracts.length },
  { id: 'lettere', label: 'Lettere', icon: AlertTriangle, count: lettereDaFirmare.length },
  { id: 'buste_paga', label: 'Buste paga', icon: DollarSign, count: 0 },
  { id: 'altri', label: 'Altri', icon: FileText, count: altriDaFirmare.length + comodatiDaFirmare.length }];


  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto p-4 text-center">
        <NeumorphicCard className="p-8">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Caricamento...</p>
        </NeumorphicCard>
      </div>);

  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <PageHeader title="I Miei Documenti" subtitle="Visualizza e firma i tuoi documenti" />

      {/* Tabs */}
      <SegmentedTabs tabs={tabs} active={activeTab} onChange={setActiveTab} layoutId="documenti-tab" />

      {/* Contratti Tab */}
      {activeTab === 'contratti' &&
      <div className="space-y-2">
          {toSignContracts.map((c) =>
        <DocRiga
          key={c.id}
          titolo={c.template_nome}
          sottotitolo={[c.employee_group, c.ore_settimanali && `${c.ore_settimanali}h/sett`, `inviato il ${safeFormatDate(c.data_invio)}`].filter(Boolean).join(' · ')}
          daFirmare
          onOpen={() => setViewingContract(c)} />
        )}
          {signedContracts.map((c) =>
        <DocRiga
          key={c.id}
          titolo={c.template_nome}
          sottotitolo={[c.ore_settimanali && `${c.ore_settimanali}h/sett`, `firmato il ${safeFormatDate(c.data_firma)}`].filter(Boolean).join(' · ')}
          firmato
          onOpen={() => setViewingContract(c)}>
              <button type="button" onClick={() => scaricaContratto(c)} aria-label="Scarica" className={AZIONE}>
                <Download className="w-4 h-4 text-slate-600" />
              </button>
            </DocRiga>
        )}
          {userContracts.length === 0 && <DocVuoto testo="Nessun contratto disponibile" />}
        </div>
      }

      {/* Lettere Tab */}
      {activeTab === 'lettere' &&
      <div className="space-y-2">
          {lettereDaFirmare.map((l) =>
        <DocRiga
          key={l.id}
          icon={AlertTriangle}
          titolo={titoloLettera(l)}
          sottotitolo={`Inviata il ${safeFormatDate(l.data_invio)}`}
          daFirmare
          onOpen={() => openLetter(l)} />
        )}
          {lettereFirmate.map((l) =>
        <DocRiga
          key={l.id}
          icon={AlertTriangle}
          titolo={titoloLettera(l)}
          sottotitolo={`Firmata il ${safeFormatDate(l.data_firma)}`}
          firmato
          onOpen={() => openLetter(l)} />
        )}
          {lettere.length === 0 && <DocVuoto icon={CheckCircle} testo="Nessuna lettera, tutto in regola" />}
        </div>
      }

      {/* Buste Paga Tab */}
      {activeTab === 'buste_paga' &&
      <div className="space-y-2">
          {mieBustePaga.map((busta) =>
        <DocRiga
          key={busta.id}
          icon={DollarSign}
          titolo={<span className="capitalize">{new Date(busta.mese + '-01').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })}</span>}
          sottotitolo={`Disponibile dal ${new Date(busta.created_date).toLocaleDateString('it-IT')}`}>
              <a
            href={busta.mio_pdf_url}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 px-3.5 shrink-0 rounded-xl bg-blue-50 text-blue-700 text-sm font-bold flex items-center gap-1.5">
                <Download className="w-4 h-4" />
                Scarica
              </a>
            </DocRiga>
        )}
          {mieBustePaga.length === 0 && <DocVuoto icon={DollarSign} testo="Nessuna busta paga disponibile" />}
        </div>
      }

      {viewingContract &&
      <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[120] p-0">
          <div className="w-full h-full flex flex-col bg-white">
            {/* Header */}
            <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 shadow-lg flex items-center justify-between">
              <h2 className="text-lg lg:text-xl font-bold text-slate-800">
                {viewingContract.template_nome}
              </h2>
              <button
              onClick={() => {
                setViewingContract(null);
                setSignatureName('');
              }}
              className="nav-button p-2 rounded-lg">

                <X className="w-5 h-5 text-slate-700" />
              </button>
            </div>

            {/* Contract Content - Scrollable */}
            <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-white">
              <div className="max-w-4xl mx-auto">
                <div className="neumorphic-pressed p-6 rounded-xl mb-6">
                  <pre className="whitespace-pre-wrap text-sm lg:text-base text-slate-700 font-sans leading-relaxed">
                    {viewingContract.contenuto_contratto}
                  </pre>
                </div>
              </div>
            </div>

            {/* Signature Section - Fixed at bottom */}
            <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 shadow-2xl">
              <div className="max-w-4xl mx-auto">
                {viewingContract.status === 'inviato' ?
              <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="neumorphic-pressed p-3 rounded-xl text-center">
                        <p className="text-xs text-slate-500 mb-1">Gruppo</p>
                        <p className="text-sm font-bold text-slate-700">{viewingContract.employee_group}</p>
                      </div>
                      <div className="neumorphic-pressed p-3 rounded-xl text-center">
                        <p className="text-xs text-slate-500 mb-1">Ore/Sett</p>
                        <p className="text-sm font-bold text-slate-700">{viewingContract.ore_settimanali}h</p>
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium text-slate-700 mb-2 block">
                        Firma Digitale (Nome Completo)
                      </label>
                      <input
                    type="text"
                    value={signatureName}
                    onChange={(e) => setSignatureName(e.target.value)}
                    placeholder="Mario Rossi"
                    className="w-full neumorphic-pressed px-4 py-3 rounded-xl text-slate-700 outline-none" />

                    </div>

                    <button
                  onClick={handleSign}
                  disabled={!signatureName.trim() || signContractMutation.isPending}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4 rounded-xl text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg text-base">

                      {signContractMutation.isPending ?
                  <>
                          <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Firma in corso...
                        </> :

                  <>
                          <CheckCircle className="w-6 h-6" />
                          Firma Contratto
                        </>
                  }
                    </button>

                    <div className="neumorphic-pressed p-3 rounded-xl bg-blue-50">
                      <p className="text-xs text-blue-800 text-center">
                        ℹ️ Firmando accetti i termini del contratto
                      </p>
                    </div>
                  </div> :

              <div className="neumorphic-pressed p-4 rounded-xl bg-green-50">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-green-800">Contratto Firmato</p>
                        <p className="text-xs text-green-600">
                          {safeFormatDateTime(viewingContract.data_firma)}
                        </p>
                        <p className="text-xs text-green-700 mt-1">
                          Firma: {viewingContract.firma_dipendente}
                        </p>
                      </div>
                    </div>
                  </div>
              }
              </div>
            </div>
          </div>
        </div>
      }

      {/* Letter Viewing Modal */}
      {viewingLetter &&
      <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[120] p-0">
          <div className="w-full h-full flex flex-col bg-white">
            <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 shadow-lg flex items-center justify-between">
              <h2 className="text-lg lg:text-xl font-bold text-slate-800">
                {viewingLetter.tipo === 'chiusura_procedura' ? 'Chiusura Procedura' : 'Lettera di Richiamo'}
              </h2>
              <button
              onClick={() => {
                setViewingLetter(null);
                setSignatureName('');
              }}
              className="nav-button p-2 rounded-lg">

                <X className="w-5 h-5 text-slate-700" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-white">
              <div className="max-w-4xl mx-auto">
                <div className="neumorphic-pressed p-6 rounded-xl mb-6">
                  <pre className="whitespace-pre-wrap text-sm lg:text-base text-slate-700 font-sans leading-relaxed">
                    {viewingLetter.contenuto_lettera}
                  </pre>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 shadow-2xl" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
              <div className="max-w-4xl mx-auto">
                {viewingLetter.status === 'inviata' || viewingLetter.status === 'visualizzata' ?
              <div className="space-y-3">
                    <div>
                      <label className="text-sm font-medium text-slate-700 mb-2 block">
                        Firma Digitale (Nome Completo)
                      </label>
                      <input
                    type="text"
                    value={signatureName}
                    onChange={(e) => setSignatureName(e.target.value)}
                    placeholder="Mario Rossi"
                    className="w-full neumorphic-pressed px-4 py-3 rounded-xl text-slate-700 outline-none" />

                    </div>

                    <button
                  onClick={handleSignLetter}
                  disabled={!signatureName.trim() || signLetterMutation.isPending}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4 rounded-xl text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg text-base">

                      {signLetterMutation.isPending ?
                  <>
                          <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Firma in corso...
                        </> :

                  <>
                          <CheckCircle className="w-6 h-6" />
                          Firma per Presa Visione
                        </>
                  }
                    </button>
                  </div> :

              <div className="neumorphic-pressed p-4 rounded-xl bg-green-50">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                      <div>
                        <p className="font-medium text-green-800">Lettera Firmata</p>
                        <p className="text-xs text-green-600">
                          {safeFormatDateTime(viewingLetter.data_firma)}
                        </p>
                        <p className="text-xs text-green-700 mt-1">
                          Firma: {viewingLetter.firma_dipendente}
                        </p>
                      </div>
                    </div>
                  </div>
              }
              </div>
            </div>
          </div>
        </div>
      }

      {/* Altri Documenti Tab */}
      {activeTab === 'altri' && (
        <div className="space-y-2">
          <ComodatoDivisaDipendente currentUser={currentUser} />
          <AltriDocumentiDipendente currentUser={currentUser} nascondiVuoto={comodati.length > 0} />
        </div>
      )}


    </div>);

}