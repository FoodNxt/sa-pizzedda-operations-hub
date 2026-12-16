import { useRef } from "react";
import { CheckCircle, FileText, Upload, Trash2, Loader2 } from "lucide-react";

// Un documento del profilo: stato, apertura, caricamento ed eliminazione
export default function DocumentoUpload({ titolo, url, file, uploading, disabled, onSelect, onUpload, onDelete }) {
  const inputRef = useRef(null);

  return (
    <div className="rounded-2xl border border-slate-200 p-3.5">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${url ? "bg-green-100" : "bg-slate-100"}`}>
          {url ? <CheckCircle className="w-5 h-5 text-green-600" /> : <FileText className="w-5 h-5 text-slate-500" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-slate-900 truncate">{titolo}</p>
          <p className={`text-sm truncate ${url ? "text-green-700" : file ? "text-slate-600" : "text-amber-600"}`}>
            {url ? "Caricato" : file ? file.name : "Da caricare"}
          </p>
        </div>
        {url &&
          <>
            <a href={url} target="_blank" rel="noopener noreferrer" className="h-11 px-4 shrink-0 rounded-xl bg-blue-50 text-blue-700 text-sm font-bold flex items-center">
              Apri
            </a>
            <button type="button" onClick={onDelete} aria-label="Elimina" className="w-11 h-11 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center active:scale-95 transition">
              <Trash2 className="w-4 h-4 text-red-600" />
            </button>
          </>
        }
      </div>

      {!url &&
        <div className="mt-3 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => { if (e.target.files[0]) onSelect(e.target.files[0]); }}
            className="hidden" />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full h-12 rounded-2xl border-2 border-dashed border-slate-300 text-slate-700 font-bold flex items-center justify-center gap-2 active:bg-slate-100 transition">
            <Upload className="w-4 h-4" />
            {file ? "Cambia file" : "Scegli file o foto"}
          </button>
          {file &&
            <button
              type="button"
              onClick={onUpload}
              disabled={disabled}
              className="w-full h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition">
              {uploading && <Loader2 className="w-5 h-5 animate-spin" />}
              {uploading ? "Caricamento..." : "Carica"}
            </button>
          }
        </div>
      }
    </div>);
}