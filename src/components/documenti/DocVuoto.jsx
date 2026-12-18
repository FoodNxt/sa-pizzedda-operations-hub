import { FileText } from "lucide-react";

export default function DocVuoto({ icon: Icon = FileText, testo }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center">
      <Icon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
      <p className="text-sm text-slate-500">{testo}</p>
    </div>);
}