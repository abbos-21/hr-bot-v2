import React from "react";
import { format } from "date-fns";
import { useT } from "../i18n";

interface Column {
  id: string;
  name: string;
  order: number;
  isMandatory: boolean;
  description?: string;
}

interface StageHistoryEntry {
  columnId: string;
  enteredAt: string;
  completedAt?: string;
}

interface Props {
  columns: Column[];
  stageHistory: StageHistoryEntry[];
  currentColumnId?: string | null;
}

export const WorkflowTimeline: React.FC<Props> = ({
  columns,
  stageHistory,
  currentColumnId,
}) => {
  const { t } = useT();

  const sorted = [...columns].sort((a, b) => a.order - b.order);
  const historyMap = new Map(
    stageHistory.map((h) => [h.columnId, h]),
  );

  return (
    <div className="relative pl-8 space-y-0">
      {/* Vertical line */}
      <div className="absolute left-[15px] top-3 bottom-3 w-0.5 bg-gray-200" />

      {sorted.map((col, idx) => {
        const history = historyMap.get(col.id);
        const isCompleted = !!history?.completedAt;
        const isCurrent = col.id === currentColumnId;
        const isUpcoming = !isCompleted && !isCurrent;

        return (
          <div key={col.id} className="relative flex items-start gap-4 py-3">
            {/* Circle / icon */}
            <div className="absolute left-[-32px] flex-shrink-0 z-10">
              {isCompleted ? (
                <div className="w-[30px] h-[30px] rounded-full bg-emerald-500 flex items-center justify-center shadow-sm">
                  <svg
                    className="w-4 h-4 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
              ) : isCurrent ? (
                <div className="w-[30px] h-[30px] rounded-full bg-blue-500 ring-4 ring-blue-100 flex items-center justify-center shadow-sm">
                  <div className="w-2.5 h-2.5 rounded-full bg-white" />
                </div>
              ) : (
                <div className="w-[30px] h-[30px] rounded-full bg-gray-200 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-400" />
                </div>
              )}
            </div>

            {/* Content */}
            <div
              className={`flex-1 rounded-xl p-3 transition-colors ${
                isCurrent
                  ? "bg-blue-50 border border-blue-200"
                  : isCompleted
                    ? "bg-emerald-50/50 border border-emerald-100"
                    : "bg-gray-50 border border-gray-100 opacity-60"
              }`}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <p
                  className={`text-sm font-semibold ${
                    isCurrent
                      ? "text-blue-700"
                      : isCompleted
                        ? "text-emerald-700"
                        : "text-gray-500"
                  }`}
                >
                  {col.name}
                </p>

                {col.isMandatory && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-600">
                    <svg
                      className="w-3 h-3"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m0 0v2m0-2h2m-2 0H10m5-7a3 3 0 11-6 0V7a3 3 0 116 0v4z"
                      />
                    </svg>
                    {t("workflow.mandatory")}
                  </span>
                )}

                {isCurrent && (
                  <span className="badge bg-blue-100 text-blue-700 text-[10px]">
                    {t("workflow.currentStage")}
                  </span>
                )}
              </div>

              {col.description && (
                <p className="text-xs text-gray-400 mt-1">{col.description}</p>
              )}

              {isCompleted && history?.completedAt && (
                <p className="text-xs text-emerald-500 mt-1.5">
                  {t("workflow.completedAt")}{" "}
                  {format(new Date(history.completedAt), "MMM d, yyyy HH:mm")}
                </p>
              )}

              {isCurrent && history?.enteredAt && (
                <p className="text-xs text-blue-400 mt-1.5">
                  {t("workflow.enteredAt")}{" "}
                  {format(new Date(history.enteredAt), "MMM d, yyyy HH:mm")}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
