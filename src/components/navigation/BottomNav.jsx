import { Link } from "react-router-dom";
import { LogOut, User } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function BottomNav({ items, compact, onToggleCompact, pathname, onTabClick, showLogout }) {
  const total = items.length + (showLogout ? 1 : 0);
  const perRow = compact || total <= 5 ? total : Math.ceil(total / 2);
  const cell = `flex flex-col items-center justify-center gap-1 min-w-0 rounded-2xl transition active:scale-95 ${compact ? "min-h-[48px]" : "min-h-[58px]"}`;
  const label = "max-w-full px-1 truncate text-[11px] font-semibold leading-tight";

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[100]">
      <div className="bg-white/95 backdrop-blur border-t border-slate-200 rounded-t-3xl shadow-[0_-8px_24px_rgba(15,23,42,0.08)] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <button
          onClick={onToggleCompact}
          aria-label={compact ? "Espandi menu" : "Riduci menu"}
          className="w-full flex justify-center py-2.5">
          <span className="w-10 h-1 bg-slate-300 rounded-full" />
        </button>
        <nav className="grid gap-1" style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}>
          {items.map((item) => {
            const active = pathname === item.url;
            const Icon = item.icon || User;
            return (
              <Link
                key={item.url}
                to={item.url}
                aria-current={active ? "page" : undefined}
                onClick={(e) => {
                  if (active) {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  } else {
                    onTabClick(item.url, e);
                  }
                }}
                className={`${cell} ${active ? "bg-blue-600 text-white shadow-md" : "text-slate-500 active:bg-slate-100"}`}>
                <Icon className="w-[22px] h-[22px] shrink-0" />
                {!compact && <span className={label}>{item.title}</span>}
              </Link>);
          })}
          {showLogout &&
            <button onClick={() => base44.auth.logout()} className={`${cell} text-slate-500 active:bg-slate-100`}>
              <LogOut className="w-[22px] h-[22px] shrink-0" />
              {!compact && <span className={label}>Logout</span>}
            </button>
          }
        </nav>
      </div>
    </div>);
}