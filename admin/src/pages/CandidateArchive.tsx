import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { candidatesApi, botsApi } from "../api";
import { useAuthStore } from "../store/auth";
import { useT } from "../i18n";
import { format } from "date-fns";

type Tab = "hired" | "archived";

export const CandidateArchivePage: React.FC = () => {
  const { t } = useT();
  const navigate = useNavigate();
  const { admin } = useAuthStore();
  const isAdmin = admin?.type !== "organization";

  const [tab, setTab] = useState<Tab>("hired");
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [botId, setBotId] = useState(admin?.botId || "");
  const [bots, setBots] = useState<any[]>([]);

  useEffect(() => {
    if (isAdmin) {
      botsApi.list().then(setBots);
    }
  }, [isAdmin]);

  useEffect(() => {
    setLoading(true);
    candidatesApi
      .list({ status: tab, botId: botId || undefined, search: search || undefined, limit: 100 })
      .then((r) => setCandidates(r.candidates || []))
      .finally(() => setLoading(false));
  }, [tab, botId, search]);

  // Group by updatedAt date
  const grouped = useMemo(() => {
    const map = new Map<string, any[]>();
    candidates.forEach((c) => {
      const dateKey = format(new Date(c.updatedAt), "yyyy-MM-dd");
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey)!.push(c);
    });
    // Sort descending
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [candidates]);

  const statusBadge = (status: string) => {
    if (status === "hired") return "bg-green-100 text-green-700";
    if (status === "archived") return "bg-gray-100 text-gray-600";
    return "bg-yellow-100 text-yellow-700";
  };

  return (
    <div className="overflow-auto flex-1 p-4 sm:p-6 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("archive.title")}</h1>
          <p className="text-gray-500 mt-1">{t("archive.subtitle")}</p>
        </div>
        <div className="flex gap-2 sm:gap-3 flex-wrap">
          <input
            type="text"
            placeholder={t("archive.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input w-full sm:w-52"
          />
          {isAdmin && (
            <select
              value={botId}
              onChange={(e) => setBotId(e.target.value)}
              className="input w-full sm:w-44"
            >
              <option value="">{t("analytics.allBots")}</option>
              {bots.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setTab("hired")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
            tab === "hired"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          {t("archive.hiredTab")}
        </button>
        <button
          onClick={() => setTab("archived")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
            tab === "archived"
              ? "border-blue-500 text-blue-600"
              : "border-transparent text-gray-400 hover:text-gray-600"
          }`}
        >
          {t("archive.rejectedTab")}
        </button>
      </div>

      {loading ? (
        <p className="text-gray-400 text-center py-12">{t("common.loading")}</p>
      ) : candidates.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-sm font-medium">
            {tab === "hired" ? t("archive.noHired") : t("archive.noArchived")}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([dateKey, items]) => (
            <div key={dateKey}>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {format(new Date(dateKey), "MMMM d, yyyy")}
              </h3>
              <div className="card divide-y divide-gray-100">
                {items.map((c: any) => (
                  <div
                    key={c.id}
                    onClick={() => navigate(`/candidates/${c.id}`)}
                    className="px-4 py-3 flex items-center justify-between hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full flex-shrink-0 bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold">
                        {((c.fullName || c.username || "?")[0] || "?").toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {c.fullName || c.username || t("common.unknown")}
                        </p>
                        {c.bot?.name && (
                          <p className="text-xs text-gray-400 truncate">{c.bot.name}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className={`badge text-xs ${statusBadge(c.status)}`}>
                        {c.status}
                      </span>
                      <span className="text-xs text-gray-400">
                        {format(new Date(c.updatedAt), "HH:mm")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
