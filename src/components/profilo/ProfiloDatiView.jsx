import { Phone, Calendar, MapPin, Hash, Home, CreditCard, ShoppingBag } from "lucide-react";

// Dati anagrafici in sola lettura, una riga per voce
export default function ProfiloDatiView({ user }) {
  const righe = [
    { icon: Phone, label: "Cellulare", value: user?.phone },
    { icon: Calendar, label: "Data di nascita", value: user?.data_nascita && new Date(user.data_nascita).toLocaleDateString("it-IT") },
    { icon: MapPin, label: "Città di nascita", value: user?.citta_nascita },
    { icon: Hash, label: "Codice fiscale", value: user?.codice_fiscale?.toUpperCase() },
    { icon: Home, label: "Residenza", value: [user?.indirizzo_residenza, user?.citta_residenza].filter(Boolean).join(", ") },
    { icon: CreditCard, label: "IBAN", value: user?.iban?.toUpperCase() },
    { icon: ShoppingBag, label: "Taglia maglietta", value: user?.taglia_maglietta },
    { icon: ShoppingBag, label: "Taglia scarpe", value: user?.taglia_scarpe }
  ];

  return (
    <div className="divide-y divide-slate-100">
      {righe.map(({ icon: Icon, label, value }) =>
        <div key={label} className="flex items-center gap-3 py-3">
          <div className="w-10 h-10 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center">
            <Icon className="w-5 h-5 text-slate-500" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-500">{label}</p>
            {value ?
              <p className="text-[15px] font-semibold text-slate-900 break-words">{value}</p> :
              <p className="text-[15px] font-semibold text-amber-600">Da compilare</p>
            }
          </div>
        </div>
      )}
    </div>);
}