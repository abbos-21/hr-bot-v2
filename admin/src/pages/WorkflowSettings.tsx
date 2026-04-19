import React, { useEffect, useState, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { botsApi, columnsApi } from "../api";
import { useAuthStore } from "../store/auth";
import { useT } from "../i18n";
import toast from "react-hot-toast";

interface Stage {
  id: string;
  name: string;
  description: string;
  isMandatory: boolean;
  order: number;
}

export const WorkflowSettingsPage: React.FC = () => {
  const { t } = useT();
  const { admin } = useAuthStore();
  const botId = admin?.botId || "";

  const [enableMandatorySequence, setEnableMandatorySequence] = useState(false);
  const [stages, setStages] = useState<Stage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", description: "", isMandatory: false });
  const [newStage, setNewStage] = useState({ name: "", description: "", isMandatory: false });
  const [showAdd, setShowAdd] = useState(false);

  const fetchData = useCallback(async () => {
    if (!botId) return;
    setLoading(true);
    try {
      const [bot, cols] = await Promise.all([
        botsApi.get(botId),
        columnsApi.list(botId),
      ]);
      setEnableMandatorySequence(bot.enableMandatorySequence || false);
      const sorted = (cols || [])
        .map((c: any) => ({
          id: c.id,
          name: c.name,
          description: c.description || "",
          isMandatory: c.isMandatory || false,
          order: c.order,
        }))
        .sort((a: Stage, b: Stage) => a.order - b.order);
      setStages(sorted);
    } catch {
      toast.error(t("workflow.loadError"));
    } finally {
      setLoading(false);
    }
  }, [botId, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggleSequence = async () => {
    const next = !enableMandatorySequence;
    try {
      await botsApi.update(botId, { enableMandatorySequence: next });
      setEnableMandatorySequence(next);
      toast.success(t("workflow.saved"));
    } catch {
      toast.error(t("workflow.saveFailed"));
    }
  };

  const startEdit = (stage: Stage) => {
    setEditingId(stage.id);
    setEditForm({ name: stage.name, description: stage.description, isMandatory: stage.isMandatory });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = async (id: string) => {
    try {
      await columnsApi.update(id, {
        name: editForm.name,
        description: editForm.description,
        isMandatory: editForm.isMandatory,
      });
      setStages((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...editForm } : s))
      );
      setEditingId(null);
      toast.success(t("workflow.stageSaved"));
    } catch {
      toast.error(t("workflow.saveFailed"));
    }
  };

  const addStage = async () => {
    if (!newStage.name.trim()) return;
    try {
      const created = await columnsApi.create({
        botId,
        name: newStage.name,
        description: newStage.description,
        isMandatory: newStage.isMandatory,
        order: stages.length + 1,
      });
      setStages((prev) => [
        ...prev,
        {
          id: created.id,
          name: created.name,
          description: created.description || "",
          isMandatory: created.isMandatory || false,
          order: created.order,
        },
      ]);
      setNewStage({ name: "", description: "", isMandatory: false });
      setShowAdd(false);
      toast.success(t("workflow.stageAdded"));
    } catch {
      toast.error(t("workflow.saveFailed"));
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = stages.findIndex((s) => s.id === active.id);
    const newIndex = stages.findIndex((s) => s.id === over.id);
    const reordered = arrayMove(stages, oldIndex, newIndex).map((s, i) => ({
      ...s,
      order: i + 1,
    }));
    setStages(reordered);

    try {
      await columnsApi.reorder(reordered.map((s) => ({ id: s.id, order: s.order })));
    } catch {
      toast.error(t("workflow.reorderFailed"));
      fetchData();
    }
  };

  const sensors = useSensors(useSensor(PointerSensor));

  if (!botId) {
    return (
      <div className="overflow-auto flex-1 p-4 sm:p-6 md:p-8">
        <p className="text-gray-400 text-center py-12">{t("workflow.noBotAssigned")}</p>
      </div>
    );
  }

  return (
    <div className="overflow-auto flex-1 p-4 sm:p-6 md:p-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-gray-900">{t("workflow.title")}</h1>
        <p className="text-gray-500 mt-1">{t("workflow.subtitle")}</p>
      </div>

      {loading ? (
        <p className="text-gray-400 text-center py-12">{t("common.loading")}</p>
      ) : (
        <div className="space-y-6">
          {/* Mandatory sequence toggle */}
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{t("workflow.mandatorySequence")}</h3>
                <p className="text-sm text-gray-500 mt-0.5">{t("workflow.mandatorySequenceDesc")}</p>
              </div>
              <button
                onClick={handleToggleSequence}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  enableMandatorySequence ? "bg-blue-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    enableMandatorySequence ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Stages list */}
          <div className="card">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-900">{t("workflow.stages")}</h3>
            </div>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={stages.map((s) => s.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="divide-y divide-gray-100">
                  {stages.length === 0 && (
                    <p className="text-gray-400 text-sm text-center py-8">{t("workflow.noStages")}</p>
                  )}
                  {stages.map((stage, idx) => (
                    <SortableStageRow
                      key={stage.id}
                      stage={stage}
                      idx={idx}
                      editingId={editingId}
                      editForm={editForm}
                      setEditForm={setEditForm}
                      onStartEdit={startEdit}
                      onSaveEdit={saveEdit}
                      onCancelEdit={cancelEdit}
                      t={t}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            {/* Add stage */}
            <div className="px-5 py-4 border-t border-gray-100">
              {showAdd ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={newStage.name}
                    onChange={(e) => setNewStage({ ...newStage, name: e.target.value })}
                    className="input"
                    placeholder={t("workflow.stageName")}
                    autoFocus
                  />
                  <input
                    type="text"
                    value={newStage.description}
                    onChange={(e) => setNewStage({ ...newStage, description: e.target.value })}
                    className="input"
                    placeholder={t("workflow.stageDescription")}
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={newStage.isMandatory}
                      onChange={(e) => setNewStage({ ...newStage, isMandatory: e.target.checked })}
                      className="rounded border-gray-300"
                    />
                    {t("workflow.isMandatory")}
                  </label>
                  <div className="flex gap-2">
                    <button onClick={addStage} className="btn-primary text-sm px-4 py-1.5">
                      {t("workflow.addStage")}
                    </button>
                    <button onClick={() => setShowAdd(false)} className="btn-secondary text-sm px-4 py-1.5">
                      {t("common.cancel")}
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setShowAdd(true)} className="btn-secondary text-sm">
                  + {t("workflow.addStage")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ── Sortable row ─────────────────────────────────────────────────────── */
const SortableStageRow: React.FC<{
  stage: Stage;
  idx: number;
  editingId: string | null;
  editForm: { name: string; description: string; isMandatory: boolean };
  setEditForm: (f: any) => void;
  onStartEdit: (s: Stage) => void;
  onSaveEdit: (id: string) => void;
  onCancelEdit: () => void;
  t: (k: string) => string;
}> = ({ stage, idx, editingId, editForm, setEditForm, onStartEdit, onSaveEdit, onCancelEdit, t }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: stage.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : undefined,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="px-5 py-4 flex items-start gap-3 bg-white"
    >
      {/* 6-dot drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="flex-shrink-0 mt-1 cursor-grab active:cursor-grabbing text-gray-300 hover:text-gray-500 transition-colors select-none"
      >
        <svg width="14" height="22" viewBox="0 0 14 22" fill="currentColor">
          <circle cx="3"  cy="4"  r="1.8" />
          <circle cx="11" cy="4"  r="1.8" />
          <circle cx="3"  cy="11" r="1.8" />
          <circle cx="11" cy="11" r="1.8" />
          <circle cx="3"  cy="18" r="1.8" />
          <circle cx="11" cy="18" r="1.8" />
        </svg>
      </div>

      {/* Step number */}
      <span className="flex-shrink-0 mt-1 text-xs font-bold text-gray-300 w-4 text-center">
        {idx + 1}
      </span>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {editingId === stage.id ? (
          <div className="space-y-3">
            <input
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              className="input"
              placeholder={t("workflow.stageName")}
            />
            <input
              type="text"
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              className="input"
              placeholder={t("workflow.stageDescription")}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editForm.isMandatory}
                onChange={(e) => setEditForm({ ...editForm, isMandatory: e.target.checked })}
                className="rounded border-gray-300"
              />
              {t("workflow.isMandatory")}
            </label>
            <div className="flex gap-2">
              <button onClick={() => onSaveEdit(stage.id)} className="btn-primary text-sm px-4 py-1.5">
                {t("common.save")}
              </button>
              <button onClick={onCancelEdit} className="btn-secondary text-sm px-4 py-1.5">
                {t("common.cancel")}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2">
              <p className="font-medium text-gray-900">{stage.name}</p>
              {stage.isMandatory && (
                <span className="badge bg-blue-100 text-blue-700 text-xs">{t("workflow.mandatory")}</span>
              )}
            </div>
            {stage.description && (
              <p className="text-sm text-gray-500 mt-0.5">{stage.description}</p>
            )}
          </div>
        )}
      </div>

      {/* Edit button */}
      {editingId !== stage.id && (
        <button
          onClick={() => onStartEdit(stage)}
          className="flex-shrink-0 text-gray-400 hover:text-blue-600 text-sm transition-colors"
        >
          {t("common.edit")}
        </button>
      )}
    </div>
  );
};
