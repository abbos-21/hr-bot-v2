import React, { useEffect, useState, useMemo } from "react";
import { analyticsApi, botsApi } from "../api";
import { useAuthStore } from "../store/auth";
import { useT } from "../i18n";
import { CalendarDayModal } from "../components/CalendarDayModal";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  const day = new Date(year, month - 1, 1).getDay();
  // Convert Sunday=0 to Monday-based (Mon=0, Sun=6)
  return day === 0 ? 6 : day - 1;
}

function pad(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

export const CalendarPage: React.FC = () => {
  const { t } = useT();
  const { admin } = useAuthStore();
  const isAdmin = admin?.type !== "organization";

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [botId, setBotId] = useState(admin?.botId || "");
  const [bots, setBots] = useState<any[]>([]);
  const [calData, setCalData] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    if (isAdmin) {
      botsApi.list().then(setBots);
    }
  }, [isAdmin]);

  useEffect(() => {
    setLoading(true);
    analyticsApi
      .calendar(month, year, botId || undefined)
      .then((data) => {
        // Backend returns { month, year, days: { "YYYY-MM-DD": {...} } }
        const map: Record<string, any> = {};
        if (Array.isArray(data)) {
          data.forEach((d: any) => { map[d.date] = d; });
        } else if (data?.days && typeof data.days === "object") {
          Object.assign(map, data.days);
        } else if (data && typeof data === "object") {
          Object.assign(map, data);
        }
        setCalData(map);
      })
      .catch(() => setCalData({}))
      .finally(() => setLoading(false));
  }, [month, year, botId]);

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);

  const prevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  };

  const nextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  };

  const monthLabel = useMemo(() => {
    const d = new Date(year, month - 1, 1);
    return d.toLocaleString("default", { month: "long", year: "numeric" });
  }, [year, month]);

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  // Fill remaining to complete the row
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="overflow-auto flex-1 p-4 sm:p-6 md:p-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("calendar.title")}</h1>
          <p className="text-gray-500 mt-1">{t("calendar.subtitle")}</p>
        </div>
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

      {/* Month navigation */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={prevMonth} className="btn-secondary px-3 py-1.5 text-sm">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>
        <h2 className="text-lg font-semibold text-gray-900">{monthLabel}</h2>
        <button onClick={nextMonth} className="btn-secondary px-3 py-1.5 text-sm">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>

      {loading ? (
        <p className="text-gray-400 text-center py-12">{t("common.loading")}</p>
      ) : (
        <div className="card overflow-hidden">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
            {WEEKDAYS.map((d) => (
              <div key={d} className="px-2 py-2.5 text-center text-xs font-semibold text-gray-500 uppercase">
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {cells.map((day, i) => {
              if (day === null) {
                return <div key={`empty-${i}`} className="border-b border-r border-gray-100 min-h-[96px] bg-gray-50/50" />;
              }
              const dateStr = `${year}-${pad(month)}-${pad(day)}`;
              const dayData = calData[dateStr];
              const isToday =
                day === now.getDate() &&
                month === now.getMonth() + 1 &&
                year === now.getFullYear();

              return (
                <div
                  key={dateStr}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`border-b border-r border-gray-100 min-h-[96px] p-1.5 cursor-pointer hover:bg-blue-50/50 transition-colors ${
                    isToday ? "bg-blue-50/30" : ""
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-medium ${isToday ? "text-blue-600 font-bold" : "text-gray-600"}`}>
                      {day}
                    </span>
                    {isToday && (
                      <span className="text-[9px] font-bold uppercase tracking-wide text-white bg-blue-500 px-1.5 py-0.5 rounded-full leading-none">
                        {t("common.today")}
                      </span>
                    )}
                  </div>
                  {dayData && (
                    <div className="flex flex-col gap-0.5 mt-0.5">
                      {(dayData.applications ?? 0) > 0 && (
                        <div className="flex items-center gap-1 bg-blue-50 rounded px-1.5 py-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                          <span className="text-[10px] font-semibold text-blue-700 leading-none truncate">
                            {dayData.applications} {t("calendar.applications")}
                          </span>
                        </div>
                      )}
                      {(dayData.meetings ?? 0) > 0 && (
                        <div className="flex items-center gap-1 bg-purple-50 rounded px-1.5 py-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-500 flex-shrink-0" />
                          <span className="text-[10px] font-semibold text-purple-700 leading-none truncate">
                            {dayData.meetings} {t("calendar.meetings")}
                          </span>
                        </div>
                      )}
                      {(dayData.attended ?? 0) > 0 && (
                        <div className="flex items-center gap-1 bg-green-50 rounded px-1.5 py-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
                          <span className="text-[10px] font-semibold text-green-700 leading-none truncate">
                            {dayData.attended} {t("calendar.attended")}
                          </span>
                        </div>
                      )}
                      {(dayData.noShow ?? 0) > 0 && (
                        <div className="flex items-center gap-1 bg-red-50 rounded px-1.5 py-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                          <span className="text-[10px] font-semibold text-red-700 leading-none truncate">
                            {dayData.noShow} {t("calendar.noShow")}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex flex-wrap gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-blue-100 border border-blue-200" />
              {t("calendar.applications")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-purple-100 border border-purple-200" />
              {t("calendar.meetings")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-green-100 border border-green-200" />
              {t("calendar.attended")}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-red-100 border border-red-200" />
              {t("calendar.noShow")}
            </span>
          </div>
        </div>
      )}

      {/* Day modal */}
      {selectedDate && (
        <CalendarDayModal
          date={selectedDate}
          botId={botId || undefined}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  );
};
