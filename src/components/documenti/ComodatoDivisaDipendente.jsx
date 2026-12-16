import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Shirt, CheckCircle, X, Loader2, Download
} from "lucide-react";
import DocRiga, { AZIONE } from "./DocRiga";
import { downloadComodatoPDF } from "./downloadComodatoPDF";
import NeumorphicCard from "../neumorphic/NeumorphicCard";

export default function ComodatoDivisaDipendente({ currentUser }) {
  const [viewingDoc, setViewingDoc] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [signatureName, setSignatureName] = useState(currentUser?.nome_cognome || currentUser?.full_name || '');

  const handleDownloadPDF = async (c) => {
    setDownloadingId(c.id);
    try {
      await downloadComodatoPDF(c);
    } catch (e) {
      alert('Errore durante il download del PDF: ' + (e.response?.data?.error || e.message));
    }
    setDownloadingId(null);
  };
  const queryClient = useQueryClient();

  const { data: comodati = [], isLoading } = useQuery({
    queryKey: ['miei-comodati', currentUser?.id],
    queryFn: () => base44.entities.ComodatoDivisa.filter({ user_id: currentUser.id }),
    enabled: !!currentUser
  });

  const signMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.ComodatoDivisa.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['miei-comodati'] });
      setViewingDoc(null);
      alert('Contratto di comodato firmato con successo!');
    }
  });

  const handleSign = () => {
    if (!signatureName.trim()) {
      alert('Inserisci il tuo nome per firmare');
      return;
    }
    if (!confirm('Confermi di aver letto e accettato il contratto di comodato d\'uso?')) return;

    signMutation.mutate({
      id: viewingDoc.id,
      data: {
        status: 'firmato',
        data_firma: new Date().toISOString(),
        firma_dipendente: signatureName.trim()
      }
    });
  };

  const toSign = comodati.filter(c => c.status === 'inviato');
  const signed = comodati.filter(c => c.status === 'firmato');

  if (isLoading) {
    return (
      <NeumorphicCard className="p-8 text-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-2" />
        <p className="text-slate-500">Caricamento...</p>
      </NeumorphicCard>
    );
  }

  return (
    <>
      {toSign.map(c => (
        <DocRiga
          key={c.id}
          icon={Shirt}
          titolo="Comodato d'uso divisa"
          sottotitolo={(c.elementi_consegnati || []).map(e => `${e.nome} x${e.quantita}`).join(', ')}
          daFirmare
          onOpen={() => setViewingDoc(c)} />
      ))}
      {signed.map(c => (
        <DocRiga
          key={c.id}
          icon={Shirt}
          titolo="Comodato d'uso divisa"
          sottotitolo={`Firmato il ${c.data_firma ? new Date(c.data_firma).toLocaleDateString('it-IT') : 'N/A'}`}
          firmato
          onOpen={() => setViewingDoc(c)}>
          <button
            type="button"
            onClick={() => handleDownloadPDF(c)}
            disabled={downloadingId === c.id}
            aria-label="Scarica PDF firmato"
            className={AZIONE}>
            {downloadingId === c.id ?
              <Loader2 className="w-4 h-4 text-slate-600 animate-spin" /> :
              <Download className="w-4 h-4 text-slate-600" />}
          </button>
        </DocRiga>
      ))}

      {viewingDoc && (
        <div className="fixed inset-0 flex flex-col bg-white" style={{ zIndex: 99999 }}>
          {/* Header */}
          <div className="flex-shrink-0 bg-gradient-to-br from-slate-50 to-slate-100 p-4 shadow-lg flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800">Comodato d'Uso Divisa</h2>
            <button onClick={() => setViewingDoc(null)} style={{ background: 'transparent', border: 'none', padding: '8px' }}>
              <X className="w-5 h-5 text-slate-700" />
            </button>
          </div>

          {/* Signature bar right under header - always visible, never covered */}
          {viewingDoc.status === 'inviato' && (
            <div className="flex-shrink-0 bg-white border-b-2 border-green-200 p-4 shadow-md">
              <div className="max-w-4xl mx-auto flex gap-2 items-center">
                <input
                  type="text"
                  value={signatureName}
                  onChange={e => setSignatureName(e.target.value)}
                  placeholder="Nome e Cognome"
                  className="flex-1 px-4 py-3 rounded-xl outline-none text-sm"
                  style={{ background: '#f8fafc', border: '1px solid #cbd5e1' }}
                />
                <button
                  onClick={handleSign}
                  disabled={signMutation.isPending}
                  style={{
                    background: 'linear-gradient(to right, #22c55e, #059669)',
                    color: 'white',
                    fontWeight: 'bold',
                    padding: '14px 20px',
                    borderRadius: '12px',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    fontSize: '14px',
                    whiteSpace: 'nowrap',
                    opacity: signMutation.isPending ? 0.5 : 1,
                    boxShadow: '0 4px 12px rgba(34, 197, 94, 0.4)'
                  }}
                >
                  <CheckCircle className="w-5 h-5" />
                  {signMutation.isPending ? 'Firmando...' : 'FIRMA'}
                </button>
              </div>
              <p className="text-xs text-slate-500 text-center mt-2">
                Firmando accetti i termini del contratto di comodato
              </p>
            </div>
          )}

          {/* Scrollable contract text */}
          <div className="flex-1 overflow-y-auto p-4 bg-white">
            <div className="max-w-4xl mx-auto neumorphic-pressed p-4 lg:p-6 rounded-xl">
              <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans">
                {viewingDoc.contenuto_contratto}
              </pre>
            </div>
            {viewingDoc.status === 'firmato' && (
              <div className="max-w-4xl mx-auto mt-4 neumorphic-pressed p-4 rounded-xl bg-green-50">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <div>
                    <p className="font-medium text-green-800">Contratto Firmato</p>
                    <p className="text-xs text-green-600">Firma: {viewingDoc.firma_dipendente}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}