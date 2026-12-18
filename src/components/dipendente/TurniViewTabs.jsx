import { motion } from "framer-motion";
import { Timer, Calendar, Palmtree, Thermometer } from "lucide-react";

const TABS = [
  { id: "prossimo", label: "Prossimo", icon: Timer },
  { id: "tutti", label: "Tutti", icon: Calendar },
  { id: "ferie", label: "Ferie", icon: Palmtree },
  { id: "malattia", label: "Malattia", icon: Thermometer }
];

// Segmented control con div (i button e le label hanno stili forzati dal layout globale)
export default function TurniViewTabs({ activeView, setActiveView, readOnly }) {
  const tabs = readOnly ? TABS.slice(0, 2) : TABS;

  return (
    <div
      role="radiogroup"
      aria-label="Vista turni"
      className={`grid ${readOnly ? "grid-cols-2" : "grid-cols-4"} gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200 shadow-inner`}>
      {tabs.map(({ id, label, icon: Icon }) => {
        const active = activeView === id;
        return (
          <div
            key={id}
            role="radio"
            aria-checked={active}
            tabIndex={0}
            onClick={() => setActiveView(id)}
            onKeyDown={(e) => {if (e.key === "Enter" || e.key === " ") {e.preventDefault();setActiveView(id);}}}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[60px] rounded-xl cursor-pointer select-none outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-400 ${active ? "text-white" : "text-slate-500 active:bg-slate-200"}`}>
            {active &&
              <motion.span
                layoutId="turni-tab-indicator"
                className="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-md"
                transition={{ type: "spring", stiffness: 500, damping: 38 }} />
            }
            <Icon className="relative w-5 h-5" />
            <span className="relative text-xs font-semibold tracking-tight">{label}</span>
          </div>);
      })}
    </div>);
}