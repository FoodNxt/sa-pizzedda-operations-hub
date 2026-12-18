import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { X, CheckCircle, Loader2 } from "lucide-react";
import NeumorphicCard from "../neumorphic/NeumorphicCard";
import DocRiga from "./DocRiga";
import DocVuoto from "./DocVuoto";

export default function AltriDocumentiDipendente({ currentUser, nascondiVuoto }) {
  const [viewingDoc, setViewingDoc] = useState(null);
  const [signatureName, setSignatureName] = useState(currentUser?.nome_cognome || currentUser?.full_name || "");
  const queryClient = useQueryClient();

  const { data: documenti = [], isLoading } = useQuery({
    queryKey: ["miei-altri-documenti", currentUser?.id],
    queryFn: () => base44.entities.AltroDocumento.filter({ user_id: currentUser.id }),
    enabled: !!currentUser
  });

  const signMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.AltroDocumento.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["miei-altri-documenti"] });
      setViewingDoc(null);
      alert("Documento firmato con successo!");
    }
  });

  const handleView = async (doc) => {
    setViewingDoc(doc);
    if (doc.status === "inviato") {
      await base44.entities.AltroDocumento.update(doc.id, {
        status: "visualizzato",
        data_visualizzazione: new Date().toISOString()
      });
      queryClient.invalidateQueries({ queryKey: ["miei-altri-documenti"] });
    }
  };

  const handleSign = () => {
    if (!signatureName.trim()) { alert("Inserisci il tuo nome per firmare"); return; }
    if (!confirm("Confermi di aver letto il documento e vuoi procedere con la firma?")) return;

    signMutation.mutate({
      id: viewingDoc.id,
      data: {
        status: "firmato",
        data_firma: new Date().toISOString(),
        firma_digitale: signatureName.trim()
      }
    });
  };

  const daFirmare = documenti.filter(d => d.richiede_firma && d.status !== "firmato");
  const altri = documenti.filter(d => !d.richiede_firma || d.status === "firmato");

  if (isLoading) return <NeumorphicCard className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-500" /></NeumorphicCard>;

  if (documenti.length === 0) {
    return nascondiVuoto ? null : <DocVuoto testo="Nessun altro documento disponibile" />;
  }

  return (
    <>
      {daFirmare.map(doc => (
        <DocRiga
          key={doc.id}
          titolo={doc.titolo}
          sottotitolo={`Ricevuto il ${new Date(doc.data_invio).toLocaleDateString("it-IT")}`}
          daFirmare
          onOpen={() => handleView(doc)} />
      ))}
      {altri.map(doc => (
        <DocRiga
          key={doc.id}
          titolo={doc.titolo}
          sottotitolo={doc.data_firma ? `Firmato il ${new Date(doc.data_firma).toLocaleDateString("it-IT")}` : `Ricevuto il ${new Date(doc.data_invio).toLocaleDateString("it-IT")}`}
          firmato={doc.status === "firmato"}
          onOpen={() => handleView(doc)} />
      ))}

      {/* Full-screen viewer */}
      {viewingDoc && (
        <div className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center z-[120] p-0">
          <div className="w-full h-full flex flex-col bg-white">
            <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 shadow-lg flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">{viewingDoc.titolo}</h2>
              <button onClick={() => setViewingDoc(null)} className="nav-button p-2 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 bg-white">
              <div className="max-w-4xl mx-auto neumorphic-pressed p-6 rounded-xl">
                <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans">{viewingDoc.contenuto}</pre>
              </div>
            </div>
            <div className="sticky bottom-0 bg-gradient-to-br from-slate-50 to-slate-100 p-4 shadow-2xl border-t border-slate-200" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
              <div className="max-w-4xl mx-auto">
                {viewingDoc.richiede_firma && viewingDoc.status !== "firmato" ? (
                  <div className="space-y-3">
                    <input type="text" value={signatureName} onChange={e => setSignatureName(e.target.value)} placeholder="Nome e Cognome" className="w-full neumorphic-pressed px-4 py-3 rounded-xl outline-none" />
                    <button onClick={handleSign} disabled={signMutation.isPending} className="w-full bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4 rounded-xl text-white font-bold flex items-center justify-center gap-2">
                      <CheckCircle className="w-6 h-6" /> {signMutation.isPending ? "Firma in corso..." : "Firma Documento"}
                    </button>
                  </div>
                ) : viewingDoc.status === "firmato" ? (
                  <div className="neumorphic-pressed p-4 rounded-xl bg-green-50">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-6 h-6 text-green-600" />
                      <div>
                        <p className="font-medium text-green-800">Documento Firmato</p>
                        <p className="text-xs text-green-600">Firma: {viewingDoc.firma_digitale}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="neumorphic-pressed p-4 rounded-xl bg-blue-50">
                    <p className="text-sm text-blue-800 text-center">Documento di sola lettura</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}