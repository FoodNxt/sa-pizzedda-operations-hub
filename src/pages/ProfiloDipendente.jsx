import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  User,
  Save,
  AlertCircle,
  CheckCircle,
  Phone,
  Calendar,
  MapPin,
  ShoppingBag,
  FileText,
  CreditCard,
  Trash2,
  LogOut } from
'lucide-react';
import ProfiloHeader from "../components/profilo/ProfiloHeader";
import ProfiloDatiView from "../components/profilo/ProfiloDatiView";
import DocumentoUpload from "../components/profilo/DocumentoUpload";
import NeumorphicCard from "../components/neumorphic/NeumorphicCard";
import PageHeader from "../components/dipendente/PageHeader";

export default function ProfiloDipendente() {
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    nome_cognome: '',
    ruoli_dipendente: [],
    phone: '',
    data_nascita: '',
    citta_nascita: '',
    codice_fiscale: '',
    indirizzo_residenza: '',
    citta_residenza: '',
    iban: '',
    taglia_maglietta: '',
    taglia_scarpe: '',
    cittadinanza_italiana: true
  });

  const [documentFiles, setDocumentFiles] = useState({
    documento_identita: null,
    codice_fiscale_documento: null,
    permesso_soggiorno: null
  });
  const [uploadingDocs, setUploadingDocs] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const u = await base44.auth.me();
      setFormData({
        nome_cognome: u.nome_cognome || u.full_name || '',
        ruoli_dipendente: u.ruoli_dipendente || [],
        phone: u.phone || '',
        data_nascita: u.data_nascita || '',
        citta_nascita: u.citta_nascita || '',
        codice_fiscale: u.codice_fiscale || '',
        indirizzo_residenza: u.indirizzo_residenza || '',
        citta_residenza: u.citta_residenza || '',
        iban: u.iban || '',
        taglia_maglietta: u.taglia_maglietta || '',
        taglia_scarpe: u.taglia_scarpe || '',
        cittadinanza_italiana: u.cittadinanza_italiana !== false
      });
      return u;
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      return await base44.auth.updateMe(data);
    },
    onSuccess: async (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      setSuccess('Profilo aggiornato! ✅');
      setError('');
      setEditing(false);

      // Sync taglia to contracts if changed
      if (variables.taglia_maglietta && variables.taglia_maglietta !== user?.taglia_maglietta) {
        try {
          await base44.functions.invoke('syncTagliaToContratto', { taglia_maglietta: variables.taglia_maglietta });
        } catch (e) {
          console.error('Error syncing taglia to contracts:', e);
        }
      }

      setTimeout(() => setSuccess(''), 3000);
    },
    onError: (error) => {
      setError('Errore durante l\'aggiornamento');
      setSuccess('');
    }
  });

  const handleSave = async () => {
    setError('');
    setSuccess('');

    if (!formData.nome_cognome?.trim()) {
      setError('Il Nome Cognome è obbligatorio');
      return;
    }

    if (formData.nome_cognome.trim().length < 3) {
      setError('Il Nome Cognome deve avere almeno 3 caratteri');
      return;
    }

    await updateProfileMutation.mutateAsync({
      ...formData,
      profile_manually_completed: true
    });
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        nome_cognome: user.nome_cognome || user.full_name || '',
        ruoli_dipendente: user.ruoli_dipendente || [],
        phone: user.phone || '',
        data_nascita: user.data_nascita || '',
        citta_nascita: user.citta_nascita || '',
        codice_fiscale: user.codice_fiscale || '',
        indirizzo_residenza: user.indirizzo_residenza || '',
        citta_residenza: user.citta_residenza || '',
        iban: user.iban || '',
        taglia_maglietta: user.taglia_maglietta || '',
        taglia_scarpe: user.taglia_scarpe || '',
        cittadinanza_italiana: user.cittadinanza_italiana !== false
      });
    }
    setEditing(false);
    setError('');
    setSuccess('');
  };

  const [uploadingDocType, setUploadingDocType] = useState(null);

  const handleDocumentChange = (docType, file) => {
    if (file) {
      setDocumentFiles((prev) => ({ ...prev, [docType]: file }));
    }
  };

  const handleDocumentUpload = async (docType) => {
    const file = documentFiles[docType];
    if (!file) {
      setError('Seleziona un file da caricare');
      return;
    }

    setUploadingDocType(docType);
    setUploadingDocs(true);
    setError('');

    const { file_url } = await base44.integrations.Core.UploadFile({ file });

    const fieldName = `${docType}_url`;
    await base44.auth.updateMe({ [fieldName]: file_url });

    queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    setDocumentFiles((prev) => ({ ...prev, [docType]: null }));
    setSuccess(`Documento caricato! ✅`);
    setUploadingDocs(false);
    setUploadingDocType(null);
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleDocumentDelete = async (docType) => {
    if (!confirm('Sei sicuro di voler eliminare questo documento?')) return;

    try {
      const fieldName = `${docType}_url`;
      await base44.auth.updateMe({ [fieldName]: null });
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      setSuccess('Documento eliminato');
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError('Errore durante l\'eliminazione');
    }
  };

  const handleAccountDeletion = async () => {
    if (deleteConfirmText !== 'ELIMINA IL MIO ACCOUNT') {
      setError('Testo di conferma non corretto');
      return;
    }

    try {
      setIsDeleting(true);
      setError('');
      
      await base44.functions.invoke('requestAccountDeletion', {});
      
      setSuccess('Richiesta di eliminazione inviata. Gli amministratori sono stati notificati.');
      setShowDeleteModal(false);
      setDeleteConfirmText('');
      
      setTimeout(() => {
        base44.auth.logout();
      }, 3000);
    } catch (error) {
      console.error('Error requesting account deletion:', error);
      setError('Errore durante la richiesta di eliminazione');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto p-4 text-center">
        <NeumorphicCard className="p-8">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Caricamento...</p>
        </NeumorphicCard>
      </div>);

  }

  // Check if profile is complete
  const isProfileComplete = user?.nome_cognome && user?.phone && user?.data_nascita &&
  user?.citta_nascita && user?.codice_fiscale && user?.indirizzo_residenza && user?.citta_residenza && user?.iban &&
  user?.documento_identita_url && user?.codice_fiscale_documento_url && (
  user?.cittadinanza_italiana !== false || user?.permesso_soggiorno_url);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Banner after complete profile */}
      {isProfileComplete && (!user?.ruoli_dipendente || user.ruoli_dipendente.length === 0) &&
      <NeumorphicCard className="p-4 bg-blue-50 border-2 border-blue-300">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-bold text-blue-900 mb-1">✅ Dati Ricevuti</h3>
              <p className="text-sm text-blue-800">
                Stiamo rivedendo i tuoi dati - riceverai maggiori informazioni a breve
              </p>
            </div>
          </div>
        </NeumorphicCard>
      }

      {/* Header */}
      <PageHeader title="Il Mio Profilo" subtitle="Gestisci le tue informazioni" />

      {/* Success Message */}
      {success &&
      <NeumorphicCard className="p-3 bg-green-50 border-2 border-green-400">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
            <p className="text-sm text-green-800 font-medium">{success}</p>
          </div>
        </NeumorphicCard>
      }

      <ProfiloHeader user={user} editing={editing} onEdit={() => setEditing(true)} />

      {/* Dati Anagrafici */}
      <NeumorphicCard className="p-4 lg:p-6">
        <h3 className="text-base lg:text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-blue-600" />
          Dati Anagrafici
        </h3>

        {editing ?
        <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block">
                Nome Cognome <span className="text-red-600">*</span>
              </label>
              <input
              type="text"
              value={formData.nome_cognome}
              onChange={(e) => setFormData({ ...formData, nome_cognome: e.target.value })}
              placeholder="Mario Rossi"
              className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white text-sm" />

            </div>

            {user?.user_type === 'dipendente' &&
          <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">
                  Ruoli
                </label>
                <div className="w-full neumorphic-pressed px-4 py-3 rounded-xl bg-slate-50">
                  <div className="flex flex-wrap gap-2">
                    {user.ruoli_dipendente && user.ruoli_dipendente.length > 0 ?
                user.ruoli_dipendente.map((role, idx) =>
                <span key={idx} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-medium">
                          {role}
                        </span>
                ) :

                <span className="text-sm text-slate-500">Nessun ruolo</span>
                }
                  </div>
                </div>
              </div>
          }

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Data di Nascita
                </label>
                <input
                type="date"
                value={formData.data_nascita}
                onChange={(e) => setFormData({ ...formData, data_nascita: e.target.value })}
                className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white text-sm" />

              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Città di Nascita
                </label>
                <input
                type="text"
                value={formData.citta_nascita}
                onChange={(e) => setFormData({ ...formData, citta_nascita: e.target.value })}
                placeholder="Milano"
                className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white text-sm" />

              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block">
                  Codice Fiscale
                </label>
                <input
                type="text"
                value={formData.codice_fiscale}
                onChange={(e) => setFormData({ ...formData, codice_fiscale: e.target.value.toUpperCase() })}
                placeholder="RSSMRA80A01H501Z"
                maxLength={16}
                className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white uppercase text-sm" />

              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Cellulare
                </label>
                <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+39 333 1234567"
                className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white text-sm" />

              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Indirizzo di Residenza
              </label>
              <input
              type="text"
              value={formData.indirizzo_residenza}
              onChange={(e) => setFormData({ ...formData, indirizzo_residenza: e.target.value })}
              placeholder="Via Roma 123"
              className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white text-sm" />

            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Città di Residenza
              </label>
              <input
              type="text"
              value={formData.citta_residenza}
              onChange={(e) => setFormData({ ...formData, citta_residenza: e.target.value })}
              placeholder="Milano"
              className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white text-sm" />

            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                IBAN
              </label>
              <input
              type="text"
              value={formData.iban}
              onChange={(e) => setFormData({ ...formData, iban: e.target.value.toUpperCase() })}
              placeholder="IT60 X054 2811 1010 0000 0123 456"
              maxLength={34}
              className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white uppercase text-sm" />

            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" />
                Taglia Maglietta
              </label>
              <select
              value={formData.taglia_maglietta}
              onChange={(e) => setFormData({ ...formData, taglia_maglietta: e.target.value })}
              className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white text-sm">

                <option value="">-- Seleziona --</option>
                <option value="XS">XS</option>
                <option value="S">S</option>
                <option value="M">M</option>
                <option value="L">L</option>
                <option value="XL">XL</option>
                <option value="XXL">XXL</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block flex items-center gap-2">
                <ShoppingBag className="w-4 h-4" />
                Taglia Scarpe
              </label>
              <select
              value={formData.taglia_scarpe}
              onChange={(e) => setFormData({ ...formData, taglia_scarpe: e.target.value ? parseInt(e.target.value) : '' })}
              className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white text-sm">

                <option value="">-- Seleziona --</option>
                {Array.from({ length: 12 }, (_, i) => 36 + i).map(n => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-2 block">
                Hai la cittadinanza italiana?
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                  type="radio"
                  checked={formData.cittadinanza_italiana === true}
                  onChange={() => setFormData({ ...formData, cittadinanza_italiana: true })}
                  className="w-4 h-4" />

                  <span className="text-sm text-slate-700">Sì</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                  type="radio"
                  checked={formData.cittadinanza_italiana === false}
                  onChange={() => setFormData({ ...formData, cittadinanza_italiana: false })}
                  className="w-4 h-4" />

                  <span className="text-sm text-slate-700">No</span>
                </label>
              </div>
            </div>

            {error &&
          <div className="neumorphic-pressed p-3 rounded-lg bg-red-50">
                <div className="flex items-center gap-2 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <p>{error}</p>
                </div>
              </div>
          }

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <button
              onClick={handleCancel}
              className="flex-1 min-h-[48px] rounded-2xl bg-slate-100 text-slate-700 font-bold">

                Annulla
              </button>
              <button
              onClick={handleSave}
              disabled={updateProfileMutation.isPending}
              className="flex-1 min-h-[56px] bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl text-white text-lg font-bold flex items-center justify-center gap-2 disabled:opacity-50 shadow-[0_8px_20px_rgba(37,99,235,0.28)] active:scale-[0.98] transition">

                {updateProfileMutation.isPending ?
              <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Salvataggio...
                  </> :

              <>
                    <Save className="w-5 h-5" />
                    Salva
                  </>
              }
              </button>
            </div>
          </div> :

        <ProfiloDatiView user={user} />
        }
      </NeumorphicCard>

      {/* Documenti Section */}
      <NeumorphicCard className="p-4 lg:p-6">
        <h3 className="text-base lg:text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-blue-600" />
          Documenti
        </h3>

        {/* Check if anagrafica is complete */}
        {!user?.nome_cognome || !user?.phone || !user?.data_nascita || !user?.citta_nascita || !user?.codice_fiscale || !user?.indirizzo_residenza || !user?.citta_residenza || !user?.iban ?
        <div className="neumorphic-pressed p-4 rounded-xl bg-yellow-50">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-800 mb-1">
                  Completa i Dati Anagrafici
                </p>
                <p className="text-xs text-yellow-700">
                  Per caricare i documenti, devi prima completare tutti i campi nella sezione "Dati Anagrafici"
                </p>
              </div>
            </div>
          </div> :

        <div className="space-y-3">
          {[
            { tipo: 'documento_identita', titolo: "Documento d'Identità" },
            { tipo: 'codice_fiscale_documento', titolo: 'Codice Fiscale' },
            ...(user?.cittadinanza_italiana === false ? [{ tipo: 'permesso_soggiorno', titolo: 'Permesso di Soggiorno' }] : [])
          ].map(({ tipo, titolo }) =>
          <DocumentoUpload
            key={tipo}
            titolo={titolo}
            url={user?.[`${tipo}_url`]}
            file={documentFiles[tipo]}
            uploading={uploadingDocType === tipo}
            disabled={uploadingDocs}
            onSelect={(file) => handleDocumentChange(tipo, file)}
            onUpload={() => handleDocumentUpload(tipo)}
            onDelete={() => handleDocumentDelete(tipo)} />
          )}
        </div>
        }
      </NeumorphicCard>

      {/* Info Box */}
      <NeumorphicCard className="p-4 bg-blue-50">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs lg:text-sm text-blue-800">
            <p className="font-medium mb-2">📝 Informazioni Importanti</p>
            <ul className="space-y-1 list-disc list-inside text-xs">
              <li>Il tuo Nome Cognome viene usato per associare turni e recensioni</li>
              <li>I documenti sono richiesti per conformità legale</li>
              <li>Tutti i dati sono archiviati in modo sicuro</li>
            </ul>
          </div>
        </div>
      </NeumorphicCard>

      {/* Logout */}
      <button
        onClick={() => base44.auth.logout()}
        className="w-full h-14 rounded-2xl bg-white border border-slate-200 text-slate-800 font-semibold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] active:bg-slate-100"
      >
        <LogOut className="w-5 h-5" />
        Logout
      </button>

      {/* Account Deletion */}
      <button
        onClick={() => setShowDeleteModal(true)}
        className="w-full h-12 text-sm font-semibold text-red-600 flex items-center justify-center gap-2"
      >
        <Trash2 className="w-4 h-4" />
        Richiedi eliminazione account
      </button>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">Elimina Account</h2>
                <p className="text-sm text-slate-600 mt-1">Questa azione è irreversibile</p>
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-red-800 font-medium mb-2">⚠️ Attenzione:</p>
              <ul className="text-xs text-red-700 space-y-1 list-disc list-inside">
                <li>Tutti i tuoi dati verranno eliminati</li>
                <li>Non potrai più accedere all'account</li>
                <li>Questa azione è permanente</li>
              </ul>
            </div>

            <div className="mb-4">
              <label className="text-sm font-medium text-slate-700 mb-2 block">
                Scrivi <span className="font-bold text-red-600">ELIMINA IL MIO ACCOUNT</span> per confermare:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="ELIMINA IL MIO ACCOUNT"
                className="w-full h-12 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 outline-none focus:border-blue-500 focus:bg-white text-sm"
              />
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmText('');
                  setError('');
                }}
                className="flex-1 px-4 py-3 rounded-xl bg-slate-100 text-slate-700 font-medium hover:bg-slate-200 transition-colors"
              >
                Annulla
              </button>
              <button
                onClick={handleAccountDeletion}
                disabled={isDeleting || deleteConfirmText !== 'ELIMINA IL MIO ACCOUNT'}
                className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? 'Elaborazione...' : 'Conferma Eliminazione'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>);

}