import React, { useEffect, useState } from "react";
import { botUsersApi, botsApi } from "../api";
import { useAuthStore } from "../store/auth";
import { useT } from "../i18n";
import { format } from "date-fns";
import toast from "react-hot-toast";

export const BotUsersPage: React.FC = () => {
  const { t } = useT();
  const { admin } = useAuthStore();
  const isAdmin = admin?.type !== "organization";

  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [botId, setBotId] = useState(admin?.botId || "");
  const [bots, setBots] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const limit = 50;

  useEffect(() => {
    if (isAdmin) {
      botsApi.list().then(setBots);
    }
  }, [isAdmin]);

  useEffect(() => {
    setLoading(true);
    botUsersApi
      .list({ botId: botId || undefined, search: search || undefined, page, limit })
      .then((r) => {
        setUsers(r.users || r.data || []);
        setTotal(r.total || 0);
      })
      .catch(() => {
        setUsers([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  }, [botId, search, page]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [botId, search]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const handleToggleBlock = async (user: any) => {
    try {
      if (user.isBlocked) {
        await botUsersApi.unblock(user.id);
        toast.success(t("botUsers.unblocked"));
      } else {
        await botUsersApi.block(user.id);
        toast.success(t("botUsers.blocked"));
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, isBlocked: !u.isBlocked } : u
        )
      );
    } catch {
      toast.error(t("botUsers.actionFailed"));
    }
  };

  const handleExport = () => {
    if (!botId) {
      toast.error(t("botUsers.selectBotFirst"));
      return;
    }
    const url = botUsersApi.exportUrl(botId);
    window.open(url, "_blank");
  };

  return (
    <div className="overflow-auto flex-1 p-4 sm:p-6 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("botUsers.title")}</h1>
          <p className="text-gray-500 mt-1">{t("botUsers.subtitle")}</p>
        </div>
        <button onClick={handleExport} className="btn-secondary text-sm">
          {t("botUsers.export")}
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 sm:gap-3 flex-wrap mb-6">
        <input
          type="text"
          placeholder={t("botUsers.searchPlaceholder")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input w-full sm:w-64"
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

      {loading ? (
        <p className="text-gray-400 text-center py-12">{t("common.loading")}</p>
      ) : users.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-sm font-medium">{t("botUsers.noUsers")}</p>
        </div>
      ) : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm min-w-[800px]">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">
                    {t("botUsers.columns.name")}
                  </th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">
                    {t("botUsers.columns.username")}
                  </th>
                  <th className="text-right px-4 py-3 text-gray-500 font-medium">
                    {t("botUsers.columns.applications")}
                  </th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">
                    {t("botUsers.columns.firstSeen")}
                  </th>
                  <th className="text-left px-4 py-3 text-gray-500 font-medium">
                    {t("botUsers.columns.lastActivity")}
                  </th>
                  <th className="text-center px-4 py-3 text-gray-500 font-medium">
                    {t("botUsers.columns.status")}
                  </th>
                  <th className="text-center px-4 py-3 text-gray-500 font-medium">
                    {t("botUsers.columns.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full flex-shrink-0 bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold">
                          {((u.fullName || u.username || "?")[0] || "?").toUpperCase()}
                        </div>
                        <span className="font-medium text-gray-900">
                          {u.fullName || u.username || t("common.unknown")}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {u.username ? `@${u.username}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700 font-medium">
                      {u.applicationCount ?? u._count?.candidates ?? 0}
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {u.createdAt ? format(new Date(u.createdAt), "MMM d, yyyy") : "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {u.lastActivityAt
                        ? format(new Date(u.lastActivityAt), "MMM d, yyyy HH:mm")
                        : u.updatedAt
                          ? format(new Date(u.updatedAt), "MMM d, yyyy HH:mm")
                          : "—"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {u.isBlocked ? (
                        <span className="badge bg-red-100 text-red-600 text-xs">{t("botUsers.statusBlocked")}</span>
                      ) : (
                        <span className="badge bg-green-100 text-green-600 text-xs">{t("botUsers.statusActive")}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleBlock(u)}
                        className={`text-xs font-medium px-3 py-1 rounded-lg transition-colors ${
                          u.isBlocked
                            ? "text-green-600 hover:bg-green-50 border border-green-200"
                            : "text-red-600 hover:bg-red-50 border border-red-200"
                        }`}
                      >
                        {u.isBlocked ? t("botUsers.unblock") : t("botUsers.block")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-xs text-gray-400">
                {t("botUsers.showing", {
                  from: (page - 1) * limit + 1,
                  to: Math.min(page * limit, total),
                  total,
                })}
              </p>
              <div className="flex gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40"
                >
                  {t("common.prev")}
                </button>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 7) {
                    pageNum = i + 1;
                  } else if (page <= 4) {
                    pageNum = i + 1;
                  } else if (page >= totalPages - 3) {
                    pageNum = totalPages - 6 + i;
                  } else {
                    pageNum = page - 3 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setPage(pageNum)}
                      className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                        page === pageNum
                          ? "bg-blue-600 text-white"
                          : "text-gray-500 hover:bg-gray-100"
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40"
                >
                  {t("common.next")}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
