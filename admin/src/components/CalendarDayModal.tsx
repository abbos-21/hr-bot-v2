import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { analyticsApi, meetingsApi } from "../api";
import { useT } from "../i18n";
import toast from "react-hot-toast";

interface Props {
  date: string;
  botId?: string;
  onClose: () => void;
}

export const CalendarDayModal: React.FC<Props> = ({ date, botId, onClose }) => {
  const { t } = useT();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"interviews" | "applications">("interviews");
  const [meetings, setMeetings] = useState<any[]>([]);

  useEffect(() => {
    setLoading(true);
    analyticsApi
      .calendarDay(date, botId)
      .then((d) => {
        setData(d);
        setMeetings(d?.meetings ?? []);
      })
      .catch(() => { setData(null); setMeetings([]); })
      .finally(() => setLoading(false));
  }, [date, botId]);

  const applications: any[] = data?.applications ?? [];

  const attendedCount = meetings.filter((m) => m.status === "attended" || m.status === "completed").length;
  const noShowCount = meetings.filter((m) => m.status === "no_show").length;

  const updateMeetingStatus = async (id: string, status: string) => {
    try {
      await meetingsApi.update(id, { status });
      setMeetings((prev) => prev.map((m) => m.id === id ? { ...m, status } : m));
      if (status === "attended") toast.success(t("meetings.attendedSuccess"));
      if (status === "no_show") toast.success(t("meetings.noShowSuccess"));
    } catch {
      toast.error(t("candidates.panel.updateFailed"));
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-[300] bg-black/40" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-[301] flex items-center justify-center p-4 pointer-events-none">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
            <div>
              <h3 className="text-base font-bold text-gray-900">
                {format(new Date(date), "MMMM d, yyyy")}
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                {t("calendar.dayDetails")}
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 text-xl leading-none"
            >
              &times;
            </button>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center py-12 text-gray-400 text-sm">
              {t("common.loading")}
            </div>
          ) : (
            <>
              {/* Summary cards */}
              <div className="grid grid-cols-4 gap-2 px-5 pt-4 pb-2 flex-shrink-0">
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-2.5 text-center">
                  <p className="text-xl font-bold text-blue-600">{applications.length}</p>
                  <p className="text-[10px] text-blue-400 font-medium mt-0.5">{t("calendar.applications")}</p>
                </div>
                <div className="bg-purple-50 border border-purple-100 rounded-xl p-2.5 text-center">
                  <p className="text-xl font-bold text-purple-600">{meetings.length}</p>
                  <p className="text-[10px] text-purple-400 font-medium mt-0.5">{t("calendar.meetings")}</p>
                </div>
                <div className="bg-green-50 border border-green-100 rounded-xl p-2.5 text-center">
                  <p className="text-xl font-bold text-green-600">{attendedCount}</p>
                  <p className="text-[10px] text-green-400 font-medium mt-0.5">{t("calendar.attended")}</p>
                </div>
                <div className="bg-red-50 border border-red-100 rounded-xl p-2.5 text-center">
                  <p className="text-xl font-bold text-red-600">{noShowCount}</p>
                  <p className="text-[10px] text-red-400 font-medium mt-0.5">{t("calendar.noShow")}</p>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex mx-5 mt-2 border-b border-gray-100 flex-shrink-0">
                <button
                  onClick={() => setTab("interviews")}
                  className={`px-3 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                    tab === "interviews"
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-400 hover:text-gray-600"
                  }`}
                >
                  {t("calendar.scheduledInterviews")}
                </button>
                <button
                  onClick={() => setTab("applications")}
                  className={`px-3 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors ${
                    tab === "applications"
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-400 hover:text-gray-600"
                  }`}
                >
                  {t("calendar.newApplications")}
                </button>
              </div>

              {/* Tab content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-2">
                {tab === "interviews" && (
                  <>
                    {meetings.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-4">
                        {t("calendar.noInterviews")}
                      </p>
                    ) : (
                      meetings.map((m: any) => {
                        const dt = new Date(m.scheduledAt);
                        const isPast = dt < new Date();
                        const isAttended = m.status === "attended" || m.status === "completed";
                        const isNoShow = m.status === "no_show";
                        const isCancelled = m.status === "cancelled";
                        const awaitingMark = isPast && m.status === "scheduled";

                        const cardBorder = isCancelled
                          ? "border-gray-100 bg-gray-50 opacity-70"
                          : isAttended
                            ? "border-green-100 bg-green-50"
                            : isNoShow
                              ? "border-red-100 bg-red-50"
                              : awaitingMark
                                ? "border-amber-100 bg-amber-50"
                                : "border-blue-100 bg-blue-50";

                        return (
                          <div
                            key={m.id}
                            className={`rounded-xl border p-3 ${cardBorder}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-800 truncate">
                                  {m.candidate?.fullName || m.candidateName || t("common.unknown")}
                                </p>
                                <p className="text-xs text-gray-400 mt-0.5">
                                  {format(dt, "HH:mm")}
                                  {m.candidate?.position && (
                                    <span className="ml-1.5 text-indigo-500">{m.candidate.position}</span>
                                  )}
                                </p>
                                {/* Status badge */}
                                <div className="mt-1.5">
                                  {isAttended && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                                      <svg className="w-2.5 h-2.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                                      {t("meetings.attended")}
                                    </span>
                                  )}
                                  {isNoShow && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
                                      <svg className="w-2.5 h-2.5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"/></svg>
                                      {t("meetings.noShow")}
                                    </span>
                                  )}
                                  {isCancelled && (
                                    <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                                      {t("common.cancelled")}
                                    </span>
                                  )}
                                  {!isAttended && !isNoShow && !isCancelled && !awaitingMark && (
                                    <span className="text-[10px] font-semibold text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full">
                                      {t("meetings.scheduled")}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Attendance buttons — only after meeting time */}
                              {awaitingMark && (
                                <div className="flex flex-col gap-1 flex-shrink-0">
                                  <button
                                    onClick={() => updateMeetingStatus(m.id, "attended")}
                                    className="text-xs px-2 py-1 rounded-lg font-medium text-green-700 bg-green-100 hover:bg-green-200 transition-colors whitespace-nowrap"
                                  >
                                    ✓ {t("meetings.markAttended")}
                                  </button>
                                  <button
                                    onClick={() => updateMeetingStatus(m.id, "no_show")}
                                    className="text-xs px-2 py-1 rounded-lg font-medium text-red-600 bg-red-100 hover:bg-red-200 transition-colors whitespace-nowrap"
                                  >
                                    ✗ {t("meetings.markNoShow")}
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </>
                )}

                {tab === "applications" && (
                  <>
                    {applications.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-4">
                        {t("calendar.noApplications")}
                      </p>
                    ) : (
                      applications.map((app: any) => (
                        <div
                          key={app.id}
                          className="flex items-center justify-between bg-gray-50 rounded-xl p-3 border border-gray-100"
                        >
                          <div>
                            <p className="text-sm font-semibold text-gray-800">
                              {app.fullName || app.username || t("common.unknown")}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {app.position || "--"}
                            </p>
                          </div>
                          <p className="text-xs text-gray-400">
                            {(app.appliedAt ?? app.createdAt)
                              ? format(new Date(app.appliedAt ?? app.createdAt), "HH:mm")
                              : "--"}
                          </p>
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};
