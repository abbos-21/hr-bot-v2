import React, { useEffect, useState } from "react";
import { candidatesApi } from "../api";
import toast from "react-hot-toast";
import { useT } from "../i18n";

interface CandidateInfo {
  fullName?: string;
  username?: string;
  profilePhoto?: string;
  botId?: string;
  applicationCount?: number;
}

interface Props {
  candidateId: string;
  action: "hire" | "archive";
  candidate: CandidateInfo;
  onClose: () => void;
  onComplete: () => void;
}

export const ScopeSelectionModal: React.FC<Props> = ({
  candidateId,
  action,
  candidate,
  onClose,
  onComplete,
}) => {
  const { t } = useT();
  const [scope, setScope] = useState<"single" | "all">("single");
  const [otherIds, setOtherIds] = useState<string[]>([]);
  const [loadingOthers, setLoadingOthers] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const totalCount = candidate.applicationCount ?? 1;
  const displayName = candidate.fullName || candidate.username || t("common.unknown");
  const initials = displayName[0]?.toUpperCase() ?? "?";

  useEffect(() => {
    setLoadingOthers(true);
    candidatesApi
      .otherApplications(candidateId)
      .then((data: any[]) => setOtherIds((data || []).map((a: any) => a.id)))
      .catch(() => setOtherIds([]))
      .finally(() => setLoadingOthers(false));
  }, [candidateId]);

  const statusMap: Record<string, string> = { hire: "hired", archive: "archived" };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (scope === "all") {
        await candidatesApi.bulkStatus([candidateId, ...otherIds], statusMap[action]);
      } else {
        await candidatesApi.update(candidateId, { status: statusMap[action] });
      }
      toast.success(t("scope.success"));
      onComplete();
    } catch {
      toast.error(t("scope.failed"));
    }
    setSubmitting(false);
  };

  const isHire = action === "hire";
  const actionBtnClass = isHire
    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
    : "bg-gray-700 hover:bg-gray-800 text-white";
  const actionLabel = isHire ? t("scope.hireAction") : t("scope.archiveAction");

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-[300] bg-black/40" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-[301] flex items-center justify-center p-4 pointer-events-none">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-sm flex flex-col pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* ── Top: candidate identity ── */}
          <div className="flex flex-col items-center gap-2 px-6 pt-6 pb-5 border-b border-gray-100">
            {candidate.profilePhoto ? (
              <img
                src={`/uploads/${candidate.botId}/${candidate.profilePhoto.split(/[\/\\]/).pop()}`}
                className="w-16 h-16 rounded-full object-cover border-2 border-gray-100 shadow-sm"
                alt=""
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-2xl font-bold shadow-sm">
                {initials}
              </div>
            )}
            <div className="text-center">
              <p className="font-bold text-gray-900 text-base leading-snug">{displayName}</p>
              {candidate.username && (
                <p className="text-sm text-gray-400 mt-0.5">@{candidate.username}</p>
              )}
            </div>
          </div>

          {/* ── Middle: scope radio options ── */}
          <div className="px-5 py-4 space-y-2.5">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              {isHire ? t("scope.titleHire") : t("scope.titleArchive")}
            </p>

            {/* Option 1: only this */}
            <label
              className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-colors ${
                scope === "single"
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                scope === "single" ? "border-blue-500" : "border-gray-300"
              }`}>
                {scope === "single" && (
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                )}
              </div>
              <input
                type="radio"
                className="sr-only"
                checked={scope === "single"}
                onChange={() => setScope("single")}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800">{t("scope.onlyThis")}</p>
                <p className="text-xs text-gray-400 mt-0.5">{t("scope.onlyThisDesc")}</p>
              </div>
            </label>

            {/* Option 2: all applications */}
            <label
              className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-colors ${
                scope === "all"
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                scope === "all" ? "border-blue-500" : "border-gray-300"
              }`}>
                {scope === "all" && (
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                )}
              </div>
              <input
                type="radio"
                className="sr-only"
                checked={scope === "all"}
                onChange={() => setScope("all")}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800">
                  {t("scope.allApplications", { count: totalCount })}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{t("scope.allApplicationsDesc")}</p>
              </div>
            </label>
          </div>

          {/* ── Bottom: action button ── */}
          <div className="px-5 pb-5 pt-1 flex gap-2.5">
            <button
              onClick={onClose}
              className="flex-none px-4 py-2.5 text-sm font-semibold text-gray-500 hover:bg-gray-100 rounded-xl transition-colors"
            >
              {t("common.cancel")}
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting || loadingOthers}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-colors disabled:opacity-40 ${actionBtnClass}`}
            >
              {submitting ? t("common.saving") : actionLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
