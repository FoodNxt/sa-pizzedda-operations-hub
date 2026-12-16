import { motion } from "framer-motion";

const COLS = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5" };

// Stesso selettore di vista della pagina Turni: tabs = [{ id, label, icon, count }]
export default function SegmentedTabs({ tabs, active, onChange, layoutId = "segmented-tab" }) {
  return (
    <div role="tablist" className={`grid ${COLS[tabs.length]} gap-1 p-1 rounded-2xl bg-slate-100 border border-slate-200 shadow-inner`}>
      {tabs.map(({ id, label, icon: Icon, count }) => {
        const on = active === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(id)}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[60px] min-w-0 rounded-xl transition-colors ${on ? "text-white" : "text-slate-500 active:bg-slate-200"}`}>
            {on &&
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-md"
                transition={{ type: "spring", stiffness: 500, damping: 38 }} />
            }
            <Icon className="relative w-5 h-5" />
            <span className="relative max-w-full truncate px-0.5 text-[11px] font-semibold tracking-tight">{label}</span>
            {count > 0 &&
              <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {count}
              </span>
            }
          </button>);
      })}
    </div>);
}