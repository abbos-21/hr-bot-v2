import React, { useEffect, useState, useRef } from "react";
import { tagsApi } from "../api";
import { useT } from "../i18n";

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface CandidateTag {
  tag: Tag;
}

interface Props {
  candidateId: string;
  botId: string;
  currentTags: CandidateTag[];
  onTagsChange: () => void;
}

const PRESET_COLORS = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
];

export const TagSelector: React.FC<Props> = ({
  candidateId,
  botId,
  currentTags,
  onTagsChange,
}) => {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [allTags, setAllTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState(PRESET_COLORS[0]);
  const [creating, setCreating] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const assignedIds = new Set(currentTags.map((ct) => ct.tag.id));

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    tagsApi
      .list(botId)
      .then(setAllTags)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open, botId]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleAssign = async (tagId: string) => {
    try {
      await tagsApi.assign(candidateId, tagId);
      onTagsChange();
    } catch {
      /* ignore */
    }
  };

  const handleUnassign = async (tagId: string) => {
    try {
      await tagsApi.unassign(candidateId, tagId);
      onTagsChange();
    } catch {
      /* ignore */
    }
  };

  const handleCreate = async () => {
    if (!newTagName.trim() || creating) return;
    setCreating(true);
    try {
      const tag = await tagsApi.create({
        name: newTagName.trim(),
        color: newTagColor,
        botId,
      });
      setAllTags((prev) => [...prev, tag]);
      await tagsApi.assign(candidateId, tag.id);
      setNewTagName("");
      setNewTagColor(PRESET_COLORS[0]);
      onTagsChange();
    } catch {
      /* ignore */
    }
    setCreating(false);
  };

  const availableTags = allTags.filter((tag) => !assignedIds.has(tag.id));

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Current tags */}
      <div className="flex flex-wrap items-center gap-1.5">
        {currentTags.map((ct) => (
          <span
            key={ct.tag.id}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-white"
            style={{ backgroundColor: ct.tag.color || "#6B7280" }}
          >
            {ct.tag.name}
            <button
              onClick={() => handleUnassign(ct.tag.id)}
              className="ml-0.5 hover:opacity-70 leading-none text-white/80 hover:text-white"
            >
              &times;
            </button>
          </span>
        ))}
        <button
          onClick={() => setOpen(!open)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 hover:bg-gray-200 transition-colors"
        >
          + {t("tags.addTag")}
        </button>
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-4 text-center text-sm text-gray-400">
              {t("common.loading")}
            </div>
          ) : (
            <>
              {/* Available tags list */}
              <div className="max-h-48 overflow-y-auto">
                {availableTags.length === 0 ? (
                  <p className="p-3 text-xs text-gray-400 text-center">
                    {t("tags.noAvailable")}
                  </p>
                ) : (
                  availableTags.map((tag) => (
                    <button
                      key={tag.id}
                      onClick={() => handleAssign(tag.id)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50 transition-colors text-left"
                    >
                      <span
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: tag.color || "#6B7280" }}
                      />
                      <span className="text-sm text-gray-700">{tag.name}</span>
                    </button>
                  ))
                )}
              </div>

              {/* Create new tag */}
              <div className="border-t border-gray-100 p-3 space-y-2">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  {t("tags.createNew")}
                </p>
                <div className="flex gap-2">
                  <input
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                    placeholder={t("tags.namePlaceholder")}
                    className="flex-1 text-sm border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-300"
                  />
                  <button
                    onClick={handleCreate}
                    disabled={!newTagName.trim() || creating}
                    className="px-2 py-1.5 text-xs font-semibold text-white bg-blue-500 hover:bg-blue-600 disabled:opacity-40 rounded-lg transition-colors"
                  >
                    +
                  </button>
                </div>
                <div className="flex gap-1.5">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      onClick={() => setNewTagColor(color)}
                      className={`w-6 h-6 rounded-full transition-all ${
                        newTagColor === color
                          ? "ring-2 ring-offset-1 ring-blue-400 scale-110"
                          : "hover:scale-105"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
