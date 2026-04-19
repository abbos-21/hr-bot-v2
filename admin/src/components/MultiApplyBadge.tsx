import React, { useState, useRef, useEffect } from "react";
import ReactDOM from "react-dom";
import { format } from "date-fns";
import { candidatesApi } from "../api";
import { useT } from "../i18n";

interface Props {
  candidateId: string;
  applicationCount: number;
  onSelectCandidate?: (id: string) => void;
}

export const MultiApplyBadge: React.FC<Props> = ({
  candidateId,
  applicationCount,
  onSelectCandidate,
}) => {
  const { t } = useT();
  const [showPopup, setShowPopup] = useState(false);
  const [popupPos, setPopupPos] = useState({ top: 0, left: 0 });
  const [applications, setApplications] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showPopup) return;
    const handler = (e: MouseEvent) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(e.target as Node) &&
        btnRef.current &&
        !btnRef.current.contains(e.target as Node)
      ) {
        setShowPopup(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showPopup]);

  if (applicationCount <= 1) return null;

  const handleOpen = async () => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPopupPos({
        top: rect.bottom + window.scrollY + 6,
        left: rect.right + window.scrollX - 288, // 288 = w-72
      });
    }
    setShowPopup((v) => !v);
    if (applications !== null) return;
    setLoading(true);
    try {
      const data = await candidatesApi.otherApplications(candidateId);
      setApplications(data);
    } catch {
      setApplications([]);
    }
    setLoading(false);
  };

  const STATUS_STYLES: Record<string, string> = {
    active: "bg-blue-50 text-blue-600",
    hired: "bg-green-100 text-green-700",
    archived: "bg-gray-200 text-gray-500",
    incomplete: "bg-gray-100 text-gray-700",
  };

  const popup = showPopup
    ? ReactDOM.createPortal(
        <div
          ref={popupRef}
          style={{ position: "absolute", top: popupPos.top, left: popupPos.left, zIndex: 9999 }}
          className="w-72 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden"
        >
          {/* Header */}
          <div className="px-3 py-2 border-b border-gray-100">
            <span className="badge bg-purple-100 text-purple-700 text-[10px] font-bold uppercase tracking-wider">
              {t("multiApply.label")}
            </span>
          </div>

          {/* Content */}
          <div className="max-h-60 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-sm text-gray-400">
                {t("common.loading")}
              </div>
            ) : !applications || applications.length === 0 ? (
              <p className="p-4 text-center text-sm text-gray-400">
                {t("multiApply.noOther")}
              </p>
            ) : (
              applications.map((app: any) => {
                const initials = (
                  (app.fullName || app.username || "?")[0] || "?"
                ).toUpperCase();
                return (
                  <div
                    key={app.id}
                    onClick={() => {
                      setShowPopup(false);
                      onSelectCandidate?.(app.id);
                    }}
                    className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-blue-50 border-b border-gray-50 last:border-b-0 cursor-pointer"
                  >
                    {/* Avatar */}
                    {app.profilePhoto ? (
                      <img
                        src={`/uploads/${app.botId}/${app.profilePhoto.split(/[\/\\]/).pop()}`}
                        className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-gray-100"
                        alt=""
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {initials}
                      </div>
                    )}
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">
                        {app.fullName || app.username || "--"}
                      </p>
                      <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                        {app.position && (
                          <span className="text-[10px] text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-full truncate max-w-[80px]">
                            {app.position}
                          </span>
                        )}
                        {app.branch?.name && (
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full truncate max-w-[80px]">
                            {app.branch.name}
                          </span>
                        )}
                      </div>
                    </div>
                    {/* Status + date */}
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span
                        className={`badge text-[10px] ${
                          STATUS_STYLES[app.status] || "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {app.status}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {(app.appliedAt ?? app.createdAt)
                          ? format(new Date(app.appliedAt ?? app.createdAt), "MMM d")
                          : ""}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <span className="inline-block">
      <button
        ref={btnRef}
        onClick={handleOpen}
        className="inline-flex items-center gap-1 h-[20px] px-1.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-700 hover:bg-amber-200 transition-colors cursor-pointer border border-amber-200"
        title={t("multiApply.badge")}
      >
        <svg className="w-3 h-3 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
        </svg>
        x{applicationCount} ariza
      </button>
      {popup}
    </span>
  );
};
