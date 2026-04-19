/**
 * CandidateDetailPanel
 *
 * Two modes:
 *  inline=false (default) - Pipeline: fixed right-side overlay with dark backdrop
 *  inline=true            - Chats: plain flex column inside parent container
 */
import React, { useEffect, useState, useRef } from "react";
import { format } from "date-fns";
import {
  candidatesApi,
  messagesApi,
  filesApi,
  columnsApi,
  meetingsApi,
} from "../api";
import { useWebSocket } from "../hooks/useWebSocket";
import toast from "react-hot-toast";
import { useT } from "../i18n";
import { isViewableInBrowser } from "../utils/media";
import { WorkflowTimeline } from "./WorkflowTimeline";
import { TagSelector } from "./TagSelector";
import { MultiApplyBadge } from "./MultiApplyBadge";
import { ScopeSelectionModal } from "./ScopeSelectionModal";

interface Props {
  candidateId: string | null;
  columns?: any[] | null;
  onClose: () => void;
  onStatusChange?: (
    id: string,
    status: string,
    columnId?: string | null,
  ) => void;
  /** inline=true: no fixed overlay, renders as plain block inside parent */
  inline?: boolean;
}

export const CandidateDetailPanel: React.FC<Props> = ({
  candidateId,
  columns: columnsProp,
  onClose,
  onStatusChange,
  inline = false,
}) => {
  const { t, lang } = useT();
  const [candidate, setCandidate] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [columns, setColumns] = useState<any[]>(columnsProp ?? []);
  const [tab, setTab] = useState<"answers" | "chat" | "files" | "meetings">(
    "answers",
  );
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [showMeetingForm, setShowMeetingForm] = useState(false);
  const [meetingForm, setMeetingForm] = useState({
    scheduledAt: "",
    note: "",
    reminderMinutes: 30,
  });
  const [schedulingMeeting, setSchedulingMeeting] = useState(false);
  const [stageHistory, setStageHistory] = useState<any[]>([]);
  const [showWorkflow, setShowWorkflow] = useState(false);
  const [scopeModal, setScopeModal] = useState<{ action: "hire" | "archive" } | null>(null);

  useEffect(() => {
    if (columnsProp !== undefined) {
      setColumns(columnsProp ?? []);
      return;
    }
    columnsApi
      .list()
      .then(setColumns)
      .catch(() => {});
  }, [columnsProp]);

  useEffect(() => {
    if (!candidateId) {
      setCandidate(null);
      return;
    }
    setLoading(true);
    setTab("answers");
    Promise.all([
      candidatesApi.get(candidateId),
      messagesApi.list(candidateId),
      meetingsApi.list(candidateId),
      candidatesApi.stageHistory(candidateId),
    ])
      .then(([c, m, mt, sh]) => {
        setCandidate(c);
        setMessages(m);
        setMeetings(mt);
        setStageHistory(sh);
      })
      .finally(() => setLoading(false));
  }, [candidateId]);

  useEffect(() => {
    if (tab === "chat")
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, tab]);

  useWebSocket({
    NEW_MESSAGE: (payload) => {
      if (payload?.candidateId !== candidateId) return;
      if (payload?.message?.direction !== "inbound") return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === payload.message.id)) return prev;
        return [...prev, payload.message];
      });
    },
  });

  const reloadCandidate = async () => {
    if (!candidateId) return;
    const [c, sh] = await Promise.all([
      candidatesApi.get(candidateId),
      candidatesApi.stageHistory(candidateId),
    ]);
    setCandidate(c);
    setStageHistory(sh);
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!candidate) return;
    await candidatesApi.update(candidate.id, { status: newStatus });
    const updated = {
      ...candidate,
      status: newStatus,
      columnId:
        newStatus === "hired" || newStatus === "archived"
          ? null
          : candidate.columnId,
    };
    setCandidate(updated);
    onStatusChange?.(candidate.id, newStatus);
    toast.success(t("candidates.panel.statusUpdated"));
  };

  const handleColumnChange = async (columnId: string) => {
    if (!candidate) return;
    await candidatesApi.update(candidate.id, { columnId, status: "active" });
    setCandidate((c: any) => ({ ...c, columnId, status: "active" }));
    onStatusChange?.(candidate.id, "active", columnId);
    toast.success(t("candidates.panel.stageUpdated"));
  };

  const handleSendMessage = async () => {
    if (!msgText.trim() || !candidate || sending) return;
    setSending(true);
    try {
      const msg = await messagesApi.send(candidate.id, {
        text: msgText.trim(),
      });
      setMessages((prev) => [...prev, msg]);
      setMsgText("");
    } catch {
      toast.error(t("candidates.panel.failedToSend"));
    }
    setSending(false);
  };

  const handleSendFile = async (file: File) => {
    if (!candidate) return;
    try {
      const msg = await messagesApi.sendMedia(candidate.id, file, "document");
      setMessages((prev) => [...prev, msg]);
    } catch {
      toast.error(t("candidates.panel.failedToSendFile"));
    }
  };

  const handleAddComment = async () => {
    if (!comment.trim() || !candidate) return;
    const c = await candidatesApi.addComment(candidate.id, comment.trim());
    setCandidate((prev: any) => ({
      ...prev,
      comments: [...(prev.comments || []), c],
    }));
    setComment("");
  };

  if (!candidateId) return null;

  const photoSrc = candidate?.profilePhoto
    ? `/uploads/${candidate.botId}/${candidate.profilePhoto.split(/[\\/]/).pop()}`
    : null;

  // ── Panel body (shared between overlay and inline modes) ────────────────────
  const currentColIdx = columns.findIndex((c: any) => c.id === candidate?.columnId);

  const panelBody =
    loading || !candidate ? (
      <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
        {t("common.loading")}
      </div>
    ) : (
      <div className={`flex h-full min-h-0 ${inline ? "flex-col" : ""}`}>

        {/* ── LEFT: Hiring stages — hidden in inline/chat mode ───── */}
        {!inline && <div className="w-64 flex-shrink-0 border-r border-gray-100 flex flex-col bg-gray-50/60 overflow-y-auto">
          <div className="px-4 pt-5 pb-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              {t("candidates.panel.hiringStages")}
            </p>
          </div>

          <div className="px-3 pb-4 flex-1">
            {columns.length === 0 ? (
              <p className="text-xs text-gray-300 px-1">{t("workflow.noBotAssigned")}</p>
            ) : (
              <div className="relative">
                {/* Vertical line */}
                <div className="absolute left-[19px] top-3 bottom-3 w-px bg-gray-200" />

                {columns.map((col: any, idx: number) => {
                  const histEntry = stageHistory.find((h: any) => h.columnId === col.id);
                  const isCurrent = col.id === candidate.columnId && candidate.status === "active";
                  const isCompleted = !!histEntry && !isCurrent;
                  const isFuture = !isCurrent && !isCompleted;

                  return (
                    <div key={col.id} className="relative flex gap-3 mb-1 last:mb-0">
                      {/* Circle */}
                      <div className="flex-shrink-0 z-10 mt-2.5">
                        {isCompleted ? (
                          <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center shadow-sm">
                            <svg className="w-4 h-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                            </svg>
                          </div>
                        ) : isCurrent ? (
                          <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center shadow-md ring-2 ring-blue-200">
                            <span className="text-white text-sm font-bold">{idx + 1}</span>
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-full border-2 border-gray-200 bg-white flex items-center justify-center">
                            {idx === columns.length - 1 ? (
                              <svg className="w-4 h-4 text-gray-300" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M3 6a3 3 0 013-3h10a1 1 0 01.8 1.6L14.25 7l2.55 2.4A1 1 0 0116 11H6a1 1 0 00-1 1v3a1 1 0 11-2 0V6z" clipRule="evenodd"/>
                              </svg>
                            ) : (
                              <span className="text-gray-300 text-xs font-bold">{idx + 1}</span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className={`flex-1 min-w-0 rounded-xl p-2.5 mb-1.5 ${isCurrent ? "bg-white shadow-sm border border-blue-100" : "bg-transparent"}`}>
                        <p className={`text-xs font-bold uppercase tracking-wide leading-tight ${isCurrent ? "text-blue-700" : isCompleted ? "text-gray-500" : "text-gray-400"}`}>
                          {col.name}
                        </p>
                        {isCompleted && histEntry?.enteredAt && (
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {format(new Date(histEntry.enteredAt), "d MMM • HH:mm")}
                          </p>
                        )}
                        {isCurrent && (
                          <p className="text-[10px] text-blue-400 font-medium mt-0.5">{t("workflow.currentStage")}</p>
                        )}
                        {isFuture && col.isMandatory && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full mt-1">
                            🔒 {t("workflow.mandatory") || "MAJBURIY"}
                          </span>
                        )}

                        {/* Current stage actions */}
                        {isCurrent && (
                          <div className="mt-2.5 space-y-1.5">
                            <button
                              onClick={() => { setTab("meetings"); }}
                              className="w-full text-left text-[11px] font-semibold text-blue-600 border border-blue-200 rounded-lg px-2.5 py-1.5 hover:bg-blue-50 transition-colors flex items-center gap-1.5"
                            >
                              <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd"/></svg>
                              {t("meetings.schedule")}
                            </button>
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => {
                                  if ((candidate.applicationCount ?? 1) > 1) setScopeModal({ action: "hire" });
                                  else handleStatusChange("hired");
                                }}
                                className="flex-1 text-[11px] font-bold text-white bg-emerald-500 hover:bg-emerald-600 rounded-lg px-2 py-1.5 transition-colors"
                              >
                                {t("candidates.panel.approve")}
                              </button>
                              <button
                                onClick={() => {
                                  if ((candidate.applicationCount ?? 1) > 1) setScopeModal({ action: "archive" });
                                  else handleStatusChange("archived");
                                }}
                                className="flex-1 text-[11px] font-bold text-red-500 border border-red-200 hover:bg-red-50 rounded-lg px-2 py-1.5 transition-colors"
                              >
                                {t("candidates.panel.reject")}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Non-pipeline actions */}
            <div className="mt-3 space-y-2">
              {candidate.status === "incomplete" && (
                <button
                  onClick={() => handleStatusChange("active")}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors"
                >
                  {t("candidates.panel.moveToPipeline")}
                </button>
              )}
              {candidate.status === "active" && !candidate.columnId && (
                <>
                  <button
                    onClick={() => {
                      if ((candidate.applicationCount ?? 1) > 1) setScopeModal({ action: "hire" });
                      else handleStatusChange("hired");
                    }}
                    className="w-full py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition-colors"
                  >
                    {t("candidates.panel.markAsHired")}
                  </button>
                  <button
                    onClick={() => {
                      if ((candidate.applicationCount ?? 1) > 1) setScopeModal({ action: "archive" });
                      else handleStatusChange("archived");
                    }}
                    className="w-full py-2 border border-red-200 text-red-500 hover:bg-red-50 text-xs font-bold rounded-xl transition-colors"
                  >
                    {t("candidates.panel.archiveCandidate")}
                  </button>
                </>
              )}
              {candidate.status === "hired" && (
                <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2.5">
                  <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                  <p className="text-xs font-bold text-emerald-700">{t("candidates.statuses.hired")}</p>
                </div>
              )}
              {candidate.status === "archived" && (
                <button
                  onClick={() => handleStatusChange("active")}
                  className="w-full py-2 border border-blue-200 text-blue-600 hover:bg-blue-50 text-xs font-bold rounded-xl transition-colors"
                >
                  {t("candidates.panel.restoreToPipeline")}
                </button>
              )}
            </div>

            {/* Stage selector for manual move */}
            {candidate.status === "active" && columns.length > 0 && (
              <div className="mt-4 pt-3 border-t border-gray-200">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                  {t("candidates.panel.moveToStage")}
                </p>
                <select
                  value={candidate.columnId || ""}
                  onChange={(e) => handleColumnChange(e.target.value)}
                  className="w-full text-xs text-gray-700 bg-white border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none"
                >
                  <option value="">-- {t("candidates.panel.unassigned")} --</option>
                  {columns.map((col: any) => (
                    <option key={col.id} value={col.id}>
                      {col.name}{col.isMandatory ? " *" : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>}

        {/* ── RIGHT: Candidate info + tabs ────────────────────────── */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">

          {/* Gradient header */}
          <div className="relative flex-shrink-0">
            <div className="h-24 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-none" />
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white text-lg leading-none transition-colors"
            >
              ×
            </button>
            {/* Avatar */}
            <div className="absolute left-5 -bottom-8">
              <div
                className="w-16 h-16 rounded-2xl bg-white shadow-lg border-2 border-white overflow-hidden cursor-pointer flex items-center justify-center"
                onClick={() => photoSrc && setLightboxSrc(photoSrc)}
              >
                {photoSrc ? (
                  <img src={photoSrc} className="w-full h-full object-cover" alt="" />
                ) : (
                  <span className="text-2xl font-bold text-gray-400">
                    {((candidate.fullName || candidate.username || "?")[0] || "?").toUpperCase()}
                  </span>
                )}
              </div>
            </div>
            {/* Telegram + Phone action icons */}
            <div className="absolute right-3 -bottom-5 flex gap-2">
              {candidate.username && (
                <a
                  href={`https://t.me/${candidate.username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full bg-white shadow border border-gray-100 flex items-center justify-center text-blue-500 hover:bg-blue-50 transition-colors"
                  title={`@${candidate.username}`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.248l-1.97 9.289c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.085 14.03l-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.731.556z"/>
                  </svg>
                </a>
              )}
              {candidate.phone && (
                <a
                  href={`tel:${candidate.phone}`}
                  className="w-9 h-9 rounded-full bg-white shadow border border-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-50 transition-colors"
                  title={candidate.phone}
                >
                  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 6V3z"/>
                  </svg>
                </a>
              )}
              <div onClick={(e) => e.stopPropagation()}>
                <MultiApplyBadge candidateId={candidate.id} applicationCount={candidate.applicationCount ?? 0} />
              </div>
            </div>
          </div>

          {/* Name + position */}
          <div className="px-5 pt-11 pb-3 border-b border-gray-100">
            <p className="text-lg font-bold text-gray-900 leading-tight">
              {candidate.fullName || candidate.username || t("common.unknown")}
            </p>
            {candidate.position && (
              <p className="text-sm font-medium text-blue-600 mt-0.5">{candidate.position}</p>
            )}
            {candidate.username && (
              <p className="text-xs text-gray-400 mt-0.5">@{candidate.username}</p>
            )}

            {/* Info row */}
            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t("candidates.panel.phone")}</p>
                <p className="text-sm font-semibold text-gray-700 mt-0.5">
                  {candidate.phone || candidate.email || "--"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t("candidates.panel.source")}</p>
                <p className="text-sm font-semibold text-gray-700 mt-0.5">Telegram Bot</p>
              </div>
              {candidate.branch && (
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t("candidates.branchLabel")}</p>
                  <p className="text-sm font-semibold text-emerald-700 mt-0.5">{candidate.branch.name}</p>
                </div>
              )}
            </div>

            {/* Tags */}
            <div className="mt-2">
              <TagSelector
                candidateId={candidate.id}
                botId={candidate.botId}
                currentTags={candidate.tags ?? []}
                onTagsChange={reloadCandidate}
              />
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-100 flex-shrink-0 overflow-x-auto">
            {(["answers", "chat", "files", "meetings"] as const).map((tabKey) => (
              <button
                key={tabKey}
                onClick={() => setTab(tabKey)}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap ${
                  tab === tabKey
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-400 hover:text-gray-600"
                }`}
              >
                {t(`candidates.panel.tabs.${tabKey}`)}
                {tabKey === "chat" && messages.length > 0 && (
                  <span className="ml-1 bg-blue-100 text-blue-600 rounded-full px-1.5 text-[10px]">
                    {messages.length}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Answers tab */}
          {tab === "answers" && (
            <div className="overflow-y-auto flex-1 p-5 space-y-5">
              {/* Basic info cards */}
              {(candidate.age || candidate.position || candidate.branch) && (
                <div className="grid grid-cols-2 gap-2">
                  {candidate.age && (
                    <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                      <p className="text-[10px] text-amber-500 font-bold uppercase tracking-wider mb-1">
                        {t("candidates.panel.age")}
                      </p>
                      <p className="text-sm font-semibold text-gray-800">{candidate.age}</p>
                    </div>
                  )}
                  {candidate.position && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3">
                      <p className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider mb-1">
                        {t("candidates.panel.position")}
                      </p>
                      <p className="text-sm font-semibold text-gray-800">{candidate.position}</p>
                    </div>
                  )}
                  {candidate.branch && (
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                      <p className="text-[10px] text-emerald-500 font-bold uppercase tracking-wider mb-1">
                        {t("candidates.branchLabel")}
                      </p>
                      <p className="text-sm font-semibold text-gray-800">{candidate.branch.name}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Categorised answers */}
              {(() => {
                const answers = (candidate.answers ?? []).filter(
                  (a: any) => !a.question?.isRequired,
                );
                if (answers.length === 0) return null;

                // Build ordered groups: categorised first (by category order), then uncategorised
                const catMap = new Map<string, { id: string; name: string; icon?: string; order: number; answers: any[] }>();
                const uncategorised: any[] = [];

                for (const answer of answers) {
                  const cat = answer.question?.category;
                  if (cat) {
                    if (!catMap.has(cat.id)) {
                      catMap.set(cat.id, {
                        id: cat.id,
                        name: cat.translations?.find((tr: any) => tr.lang === lang)?.name || cat.translations?.[0]?.name || cat.name || cat.id,
                        icon: cat.icon,
                        order: cat.order ?? 0,
                        answers: [],
                      });
                    }
                    catMap.get(cat.id)!.answers.push(answer);
                  } else {
                    uncategorised.push(answer);
                  }
                }

                const sortedGroups = Array.from(catMap.values()).sort((a, b) => a.order - b.order);

                const renderAnswer = (answer: any) => {
                  const q = answer.question?.translations?.[0]?.text || t("candidates.panel.questionFallback");
                  const isAttachment = answer.question?.type === "attachment";
                  const a = answer.option?.translations?.[0]?.text || answer.textValue || "--";
                  const matchedFile = isAttachment
                    ? candidate.files?.find((f: any) => f.fileName === a)
                    : null;
                  return (
                    <div key={answer.id} className="py-2.5 border-b border-gray-50 last:border-0">
                      <p className="text-[11px] font-medium text-gray-400 mb-0.5 leading-tight">{q}</p>
                      {isAttachment && a !== "--" ? (
                        matchedFile ? (
                          <a
                            href={filesApi.downloadUrl(matchedFile.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline"
                          >
                            <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd"/>
                            </svg>
                            {a}
                          </a>
                        ) : (
                          <p className="text-sm font-semibold text-gray-800">{a}</p>
                        )
                      ) : (
                        <p className="text-sm font-semibold text-gray-800">{a}</p>
                      )}
                    </div>
                  );
                };

                return (
                  <div className="space-y-3">
                    {sortedGroups.map((group) => (
                      <div key={group.id} className="rounded-xl border border-gray-100 overflow-hidden">
                        {/* Category header */}
                        <div className="flex items-center gap-2 px-3.5 py-2.5 bg-gray-50 border-b border-gray-100">
                          {group.icon && (
                            <span className="text-base leading-none">{group.icon}</span>
                          )}
                          <p className="text-[11px] font-bold text-gray-600 uppercase tracking-widest">
                            {group.name}
                          </p>
                          <span className="ml-auto text-[10px] font-semibold text-gray-300">
                            {group.answers.length}
                          </span>
                        </div>
                        {/* Answers */}
                        <div className="px-3.5 bg-white">
                          {group.answers.map(renderAnswer)}
                        </div>
                      </div>
                    ))}

                    {/* Uncategorised answers */}
                    {uncategorised.length > 0 && (
                      <div className="rounded-xl border border-gray-100 overflow-hidden">
                        {sortedGroups.length > 0 && (
                          <div className="flex items-center gap-2 px-3.5 py-2.5 bg-gray-50 border-b border-gray-100">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                              {t("categories.uncategorized")}
                            </p>
                            <span className="ml-auto text-[10px] font-semibold text-gray-300">
                              {uncategorised.length}
                            </span>
                          </div>
                        )}
                        <div className="px-3.5 bg-white">
                          {uncategorised.map(renderAnswer)}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
              <div
                className={
                  candidate.answers?.length > 0
                    ? "border-t border-gray-100 pt-4"
                    : ""
                }
              >
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                  {t("candidates.panel.notesHeading")}
                </p>
                {(!candidate.comments || candidate.comments.length === 0) && (
                  <p className="text-xs text-gray-300 mb-2">
                    {t("candidates.panel.noComments")}
                  </p>
                )}
                {candidate.comments?.map((c: any) => (
                  <div
                    key={c.id}
                    className="bg-amber-50 border border-amber-100 rounded-xl p-3 mb-2"
                  >
                    <p className="text-sm text-gray-700">{c.text}</p>
                    <p className="text-xs text-amber-400 mt-1">
                      {c.admin?.name} {format(new Date(c.createdAt), "MMM d")}
                    </p>
                  </div>
                ))}
                <div className="flex gap-2 mt-2">
                  <input
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                    placeholder={t("candidates.panel.addNotePlaceholder")}
                    className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-300"
                  />
                  <button
                    onClick={handleAddComment}
                    className="w-9 h-9 rounded-xl bg-amber-100 hover:bg-amber-200 flex items-center justify-center text-amber-600 transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Chat tab */}
          {tab === "chat" && (
            <div className="flex flex-col h-[300px] sm:h-[400px]">
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {messages.map((msg) => {
                  const isOut = msg.direction === "outbound";
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isOut ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                          isOut
                            ? "bg-blue-600 text-white rounded-tr-sm"
                            : "bg-gray-100 text-gray-800 rounded-tl-sm"
                        }`}
                      >
                        {msg.type === "text" && <p>{msg.text}</p>}
                        {msg.type === "photo" && (
                          <img
                            src={filesApi.serveUrl(msg.id)}
                            alt="photo"
                            className="max-w-full rounded max-h-40 object-cover cursor-zoom-in"
                            onClick={() =>
                              setLightboxSrc(filesApi.serveUrl(msg.id))
                            }
                          />
                        )}
                        {msg.type === "document" &&
                          (() => {
                            const viewable = isViewableInBrowser(msg.mimeType);
                            return (
                              <a
                                href={filesApi.serveUrl(msg.id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                {...(!viewable
                                  ? { download: msg.fileName }
                                  : {})}
                                className={`flex items-center gap-1 ${isOut ? "text-blue-100" : "text-blue-600"}`}
                              >
                                {msg.fileName ||
                                  t("candidates.panel.fileFallback")}
                              </a>
                            );
                          })()}
                        {msg.type === "voice" && (
                          <audio
                            controls
                            src={filesApi.serveUrl(msg.id)}
                            className="max-w-full h-8"
                          />
                        )}
                        <p
                          className={`text-xs mt-1 ${isOut ? "text-blue-200" : "text-gray-400"}`}
                        >
                          {format(new Date(msg.createdAt), "HH:mm")}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={chatBottomRef} />
              </div>
              <div className="p-3 border-t border-gray-100 flex gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleSendFile(f);
                    e.target.value = "";
                  }}
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors"
                >
                  📎
                </button>
                <input
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && !e.shiftKey && handleSendMessage()
                  }
                  placeholder={t("candidates.panel.messagePlaceholder")}
                  className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-300"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={sending || !msgText.trim()}
                  className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 flex items-center justify-center text-white transition-colors"
                >
                  &rarr;
                </button>
              </div>
            </div>
          )}

          {/* Files tab */}
          {tab === "files" && (
            <div className="p-5">
              {!candidate.files || candidate.files.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-4">
                  {t("candidates.panel.noFiles")}
                </p>
              ) : (
                candidate.files.map((f: any) => {
                  const viewable = isViewableInBrowser(f.mimeType);
                  return (
                    <a
                      key={f.id}
                      href={
                        viewable
                          ? filesApi.serveFileUrl(f.id)
                          : filesApi.downloadUrl(f.id)
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      {...(!viewable ? { download: f.fileName } : {})}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors mb-1"
                    >
                      <span className="text-2xl">
                        {f.mimeType === "application/pdf"
                          ? "📄"
                          : viewable
                            ? "🖼️"
                            : "📎"}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {f.fileName}
                        </p>
                        <p className="text-xs text-gray-400">
                          {format(new Date(f.createdAt), "MMM d, HH:mm")}
                        </p>
                      </div>
                    </a>
                  );
                })
              )}
            </div>
          )}

          {/* Meetings tab */}
          {tab === "meetings" && (
            <div className="p-5 space-y-3">
              <button
                onClick={() => {
                  setShowMeetingForm(!showMeetingForm);
                  setMeetingForm({
                    scheduledAt: "",
                    note: "",
                    reminderMinutes: 30,
                  });
                }}
                className="w-full py-2 text-sm font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors"
              >
                {showMeetingForm ? t("common.cancel") : t("meetings.schedule")}
              </button>

              {showMeetingForm && (
                <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {t("meetings.dateTime")}
                    </label>
                    <input
                      type="datetime-local"
                      value={meetingForm.scheduledAt}
                      onChange={(e) =>
                        setMeetingForm((f) => ({
                          ...f,
                          scheduledAt: e.target.value,
                        }))
                      }
                      className="w-full mt-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-300"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {t("meetings.note")}
                    </label>
                    <textarea
                      value={meetingForm.note}
                      onChange={(e) =>
                        setMeetingForm((f) => ({ ...f, note: e.target.value }))
                      }
                      placeholder={t("meetings.notePlaceholder")}
                      rows={2}
                      className="w-full mt-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-300 resize-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {t("meetings.reminderBefore")}
                    </label>
                    <select
                      value={meetingForm.reminderMinutes}
                      onChange={(e) =>
                        setMeetingForm((f) => ({
                          ...f,
                          reminderMinutes: Number(e.target.value),
                        }))
                      }
                      className="w-full mt-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-300"
                    >
                      <option value={10}>10 {t("meetings.minutes")}</option>
                      <option value={15}>15 {t("meetings.minutes")}</option>
                      <option value={30}>30 {t("meetings.minutes")}</option>
                      <option value={60}>1 {t("meetings.hour")}</option>
                      <option value={120}>2 {t("meetings.hours")}</option>
                      <option value={1440}>1 {t("meetings.day")}</option>
                    </select>
                  </div>
                  <button
                    disabled={schedulingMeeting || !meetingForm.scheduledAt}
                    onClick={async () => {
                      setSchedulingMeeting(true);
                      try {
                        const m = await meetingsApi.create({
                          candidateId: candidate.id,
                          scheduledAt: new Date(
                            meetingForm.scheduledAt,
                          ).toISOString(),
                          note: meetingForm.note || undefined,
                          reminderMinutes: meetingForm.reminderMinutes,
                        });
                        setMeetings((prev) => [m, ...prev]);
                        setShowMeetingForm(false);
                        setMeetingForm({
                          scheduledAt: "",
                          note: "",
                          reminderMinutes: 30,
                        });
                        toast.success(t("meetings.scheduled"));
                      } catch {
                        toast.error(t("meetings.scheduleFailed"));
                      }
                      setSchedulingMeeting(false);
                    }}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold rounded-xl transition-colors text-sm"
                  >
                    {schedulingMeeting
                      ? t("common.saving")
                      : t("meetings.schedule")}
                  </button>
                </div>
              )}

              {meetings.length === 0 && !showMeetingForm && (
                <p className="text-sm text-gray-400 text-center py-4">
                  {t("meetings.noMeetings")}
                </p>
              )}

              {meetings.map((m) => {
                const dt = new Date(m.scheduledAt);
                const isPast = dt < new Date();
                const isAttended = m.status === "attended";
                const isNoShow = m.status === "no_show";
                const isCancelled = m.status === "cancelled";
                const awaitingMark = isPast && m.status === "scheduled";

                const cardClass = isCancelled
                  ? "border-gray-200 bg-gray-50 opacity-60"
                  : isAttended
                    ? "border-green-200 bg-green-50"
                    : isNoShow
                      ? "border-red-200 bg-red-50"
                      : awaitingMark
                        ? "border-amber-200 bg-amber-50"
                        : "border-blue-200 bg-blue-50";

                const updateStatus = async (status: string) => {
                  try {
                    await meetingsApi.update(m.id, { status });
                    setMeetings((prev) =>
                      prev.map((mt) => mt.id === m.id ? { ...mt, status } : mt),
                    );
                    if (status === "attended") toast.success(t("meetings.attendedSuccess"));
                    if (status === "no_show") toast.success(t("meetings.noShowSuccess"));
                    if (status === "cancelled") {}
                  } catch {
                    toast.error(t("candidates.panel.updateFailed"));
                  }
                };

                return (
                  <div key={m.id} className={`rounded-xl border p-3 ${cardClass}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-semibold text-gray-800">
                            {format(dt, "MMM d, yyyy")} {t("meetings.at")}{" "}
                            {format(dt, "HH:mm")}
                          </p>
                          {isAttended && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                              <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>
                              {t("meetings.attended")}
                            </span>
                          )}
                          {isNoShow && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
                              <svg className="w-3 h-3" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"/></svg>
                              {t("meetings.noShow")}
                            </span>
                          )}
                          {isCancelled && (
                            <span className="text-[11px] font-semibold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                              {t("common.cancelled")}
                            </span>
                          )}
                        </div>
                        {m.note && (
                          <p className="text-xs text-gray-500 mt-1">{m.note}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          {t("meetings.reminder")}: {m.reminderMinutes}{" "}
                          {t("meetings.minBefore")}
                          {m.reminderSent && (
                            <span className="ml-1 text-green-500">
                              ({t("meetings.sent")})
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        {/* Attendance buttons — only after meeting time */}
                        {awaitingMark && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => updateStatus("attended")}
                              className="text-xs px-2 py-1 rounded-lg font-medium text-green-700 bg-green-100 hover:bg-green-200 transition-colors"
                            >
                              ✓ {t("meetings.markAttended")}
                            </button>
                            <button
                              onClick={() => updateStatus("no_show")}
                              className="text-xs px-2 py-1 rounded-lg font-medium text-red-600 bg-red-100 hover:bg-red-200 transition-colors"
                            >
                              ✗ {t("meetings.markNoShow")}
                            </button>
                          </div>
                        )}
                        <div className="flex gap-1">
                          {m.status === "scheduled" && !awaitingMark && (
                            <button
                              onClick={() => updateStatus("cancelled")}
                              className="text-xs px-2 py-1 rounded-lg text-red-600 hover:bg-red-100 transition-colors"
                            >
                              {t("common.cancel")}
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              try {
                                await meetingsApi.delete(m.id);
                                setMeetings((prev) => prev.filter((mt) => mt.id !== m.id));
                              } catch {
                                toast.error(t("candidates.panel.deleteFailed"));
                              }
                            }}
                            className="text-xs px-2 py-1 rounded-lg text-gray-400 hover:bg-gray-200 transition-colors"
                          >
                            {t("common.delete")}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {scopeModal && (
          <ScopeSelectionModal
            candidateId={candidate.id}
            action={scopeModal.action}
            candidate={{
              fullName: candidate.fullName,
              username: candidate.username,
              profilePhoto: candidate.profilePhoto,
              botId: candidate.botId,
              applicationCount: candidate.applicationCount,
            }}
            onClose={() => setScopeModal(null)}
            onComplete={() => {
              const status = scopeModal.action === "hire" ? "hired" : "archived";
              setScopeModal(null);
              reloadCandidate();
              onStatusChange?.(candidate.id, status);
            }}
          />
        )}
      </div>
    );

  // ── Lightbox (shared) ───────────────────────────────────────────────────────
  const lightbox = lightboxSrc ? (
    <div
      className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center"
      onClick={() => setLightboxSrc(null)}
    >
      <img
        src={lightboxSrc}
        alt=""
        className="max-w-[90vw] max-h-[90vh] rounded-2xl object-contain shadow-2xl"
      />
      <button className="absolute top-4 right-4 text-white text-3xl leading-none opacity-70 hover:opacity-100">
        x
      </button>
    </div>
  ) : null;

  // ── Inline mode: plain block, no fixed overlay ──────────────────────────────
  if (inline) {
    return (
      <>
        <div className="flex flex-col min-h-0 flex-1">{panelBody}</div>
        {lightbox}
      </>
    );
  }

  // ── Overlay mode: fixed panel with backdrop ─────────────────────────────────
  return (
    <>
      <div className="fixed inset-0 bg-black/10 z-30" onClick={onClose} />
      <div className="fixed top-0 right-0 h-full w-full sm:w-[780px] bg-white shadow-2xl z-40 flex flex-col">
        {panelBody}
      </div>
      {lightbox}
    </>
  );
};
