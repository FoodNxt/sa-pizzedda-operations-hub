import React from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2 } from 'lucide-react';

export default function InventarioInviato({ titolo = 'Inventario inviato correttamente', onClose }) {
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4" role="alertdialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
          <CheckCircle2 className="h-12 w-12 text-green-600" />
        </div>
        <div className="text-xl font-extrabold text-slate-900">{titolo}</div>
        <div className="mt-2 text-sm text-slate-600">Abbiamo ricevuto il tuo conteggio. Non devi fare altro.</div>
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="mt-6 w-full rounded-2xl bg-green-600 py-3 text-base font-bold text-white active:scale-95 transition"
        >
          Ho capito
        </button>
      </div>
    </div>,
    document.body
  );
}