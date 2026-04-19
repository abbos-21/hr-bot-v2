import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { demoRequestsApi } from "../api";
import { useT } from "../i18n";
import toast from "react-hot-toast";

const STATUS_COLORS: Record<string, string> = {
  new:      "bg-blue-100 text-blue-700 border-blue-200",
  viewed:   "bg-amber-100 text-amber-700 border-amber-200",
  approved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  rejected: "bg-red-100 text-red-600 border-red-200",
};

const STATUSES = ["new", "viewed", "approved", "rejected"] as const;

export const DemoRequestsPage: React.FC = () => {
  const { t } = useT();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    demoRequestsApi.list()
      .then(setRequests)
      .catch(() => toast.error(t("common.noData")))
      .finally(() => setLoading(false));
  }, []);

  const openDetail = (r: any) => {
    setSelected(r);
    setNotes(r.notes ?? "");
    // Auto-mark as viewed if new
    if (r.status === "new") updateStatus(r, "viewed");
  };

  const updateStatus = async (r: any, status: string) => {
    try {
      const updated = await demoRequestsApi.update(r.id, { status });
      setRequests(prev => prev.map(x => x.id === r.id ? { ...x, status } : x));
      if (selected?.id === r.id) setSelected((s: any) => ({ ...s, status }));
    } catch { /* silent */ }
  };

  const saveNotes = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await demoRequestsApi.update(selected.id, { notes });
      setRequests(prev => prev.map(x => x.id === selected.id ? { ...x, notes } : x));
      setSelected((s: any) => ({ ...s, notes }));
      toast.success(t("demoRequests.updated"));
    } catch {
      toast.error(t("common.noData"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm(t("demoRequests.deleteConfirm"))) return;
    try {
      await demoRequestsApi.remove(id);
      setRequests(prev => prev.filter(x => x.id !== id));
      if (selected?.id === id) setSelected(null);
      toast.success(t("demoRequests.deleted"));
    } catch {
      toast.error(t("common.noData"));
    }
  };

  const filtered = filter === "all" ? requests : requests.filter(r => r.status === filter);
  const counts = STATUSES.reduce((acc, s) => ({ ...acc, [s]: requests.filter(r => r.status === s).length }), {} as Record<string, number>);

  return (
    <div className="flex h-full min-h-0 bg-gray-50">
      {/* ── Left: list ── */}
      <div className="flex flex-col w-full max-w-lg border-r border-gray-100 bg-white flex-shrink-0">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-gray-100">
          <h1 className="text-xl font-bold text-gray-900">{t("demoRequests.title")}</h1>
          <p className="text-xs text-gray-400 mt-0.5">{t("demoRequests.subtitle")}</p>

          {/* Summary badges */}
          <div className="flex gap-2 mt-4 flex-wrap">
            <button
              onClick={() => setFilter("all")}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${filter === "all" ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"}`}
            >
              {t("common.all")} <span className="ml-1 opacity-70">{requests.length}</span>
            </button>
            {STATUSES.map(s => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${filter === s ? STATUS_COLORS[s] + " border" : "bg-white text-gray-400 border-gray-200 hover:border-gray-300"}`}
              >
                {t(`demoRequests.statuses.${s}`)}
                {counts[s] > 0 && <span className="ml-1 opacity-70">{counts[s]}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400 text-sm">{t("common.loading")}</div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2 text-gray-400">
              <svg className="w-10 h-10 opacity-30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
              </svg>
              <p className="text-sm">{t("demoRequests.empty")}</p>
            </div>
          ) : (
            filtered.map(r => (
              <button
                key={r.id}
                onClick={() => openDetail(r)}
                className={`w-full text-left px-5 py-4 hover:bg-gray-50 transition-colors ${selected?.id === r.id ? "bg-blue-50/60" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-gray-900 truncate">{r.name}</p>
                      {r.status === "new" && (
                        <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">{r.company}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{r.phone}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_COLORS[r.status] ?? STATUS_COLORS.new}`}>
                      {t(`demoRequests.statuses.${r.status}`)}
                    </span>
                    <p className="text-[10px] text-gray-400">{format(new Date(r.createdAt), "d MMM, HH:mm")}</p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ── Right: detail ── */}
      {selected ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top bar */}
          <div className="flex items-center justify-between px-8 py-5 border-b border-gray-100 bg-white flex-shrink-0">
            <div>
              <h2 className="text-lg font-bold text-gray-900">{selected.name}</h2>
              <p className="text-xs text-gray-400 mt-0.5">{format(new Date(selected.createdAt), "d MMMM yyyy, HH:mm")}</p>
            </div>
            <button
              onClick={() => remove(selected.id)}
              className="text-xs font-semibold text-red-500 hover:bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              {t("common.delete")}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-6">
            {/* Info cards */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: t("demoRequests.name"),    value: selected.name },
                { label: t("demoRequests.phone"),   value: selected.phone },
                { label: t("demoRequests.company"), value: selected.company },
              ].map(({ label, value }) => (
                <div key={label} className="bg-gray-50 border border-gray-100 rounded-2xl p-4">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">{label}</p>
                  <p className="text-sm font-semibold text-gray-800">{value}</p>
                </div>
              ))}
            </div>

            {/* Status selector */}
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">{t("demoRequests.status")}</p>
              <div className="flex gap-2 flex-wrap">
                {STATUSES.map(s => (
                  <button
                    key={s}
                    onClick={() => updateStatus(selected, s)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      selected.status === s
                        ? STATUS_COLORS[s] + " border"
                        : "bg-white text-gray-400 border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {t(`demoRequests.statuses.${s}`)}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">{t("demoRequests.notes")}</p>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder={t("demoRequests.notesPlaceholder")}
                rows={5}
                className="w-full text-sm border border-gray-200 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-blue-300 resize-none bg-white"
              />
              <button
                onClick={saveNotes}
                disabled={saving || notes === (selected.notes ?? "")}
                className="mt-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold rounded-xl transition-colors"
              >
                {saving ? t("common.saving") : t("common.save")}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-300">
          <div className="text-center space-y-2">
            <svg className="w-14 h-14 mx-auto opacity-30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            <p className="text-sm">{t("demoRequests.empty")}</p>
          </div>
        </div>
      )}
    </div>
  );
};
