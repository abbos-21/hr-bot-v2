import React, { useEffect, useState } from "react";
import { organizationsApi, botsApi, branchesApi } from "../api";
import { useT } from "../i18n";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { useConfirm } from "../components/ConfirmModal";

const UZ_MONTHS = ["Yanvar","Fevral","Mart","Aprel","May","Iyun","Iyul","Avgust","Sentabr","Oktabr","Noyabr","Dekabr"];
const UZ_MONTHS_UP = ["YANVAR","FEVRAL","MART","APREL","MAY","IYUN","IYUL","AVGUST","SENTABR","OKTABR","NOYABR","DEKABR"];

function formatOrgDate(dateStr: string, lang: string, uppercase = false): string {
  const d = new Date(dateStr);
  if (lang === "uz") {
    const months = uppercase ? UZ_MONTHS_UP : UZ_MONTHS;
    return `${String(d.getDate()).padStart(2, "0")}-${months[d.getMonth()]}, ${d.getFullYear()}`;
  }
  return format(d, "dd MMM, yyyy");
}

const BuildingIcon = ({ className = "w-9 h-9" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M4 21V8.5L12 4l8 4.5V21H4zm2-2h4v-4H6v4zm0-6h4v-4H6v4zm6 6h4v-4h-4v4zm0-6h4v-4h-4v4z"/>
    <path d="M5 8.9l7-3.9 7 3.9V7.5L12 3.5 5 7.5v1.4z"/>
  </svg>
);

const PencilIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
  </svg>
);

const PowerIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v6"/>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.8 5.8A9 9 0 1017.2 5.8"/>
  </svg>
);

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-4 h-4">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3M4 7h16"/>
  </svg>
);

export const OrganizationsPage: React.FC = () => {
  const { t, lang } = useT();
  const { confirm, element: confirmElement } = useConfirm();
  const [orgs, setOrgs] = useState<any[]>([]);
  const [deletedOrgs, setDeletedOrgs] = useState<any[]>([]);
  const [bots, setBots] = useState<any[]>([]);
  const [summary, setSummary] = useState<{ total: number; active: number; expired: number; expiringSoon: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDeleted, setShowDeleted] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    login: "",
    password: "",
    botId: "",
    branchesText: "",
    subscriptionType: "",
    subscriptionExpiresAt: "",
    autoBlockOnExpiry: false,
    platformUsageDuration: "",
  });
  const [adding, setAdding] = useState(false);
  const [editingOrg, setEditingOrg] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});

  // Branch management
  const [branchOrgId, setBranchOrgId] = useState<string | null>(null);
  const [newBranchName, setNewBranchName] = useState("");

  useEffect(() => {
    Promise.all([
      organizationsApi.list(),
      organizationsApi.listDeleted(),
      botsApi.list(),
      organizationsApi.summary().catch(() => null),
    ])
      .then(([o, d, b, s]) => {
        setOrgs(o);
        setDeletedOrgs(d);
        setBots(b);
        if (s) setSummary(s);
      })
      .finally(() => setLoading(false));
  }, []);

  const unassignedBots = bots.filter(
    (b: any) => !b.organizationId || b.organizationId === editingOrg,
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      const branches = form.branchesText.split(",").map((b) => b.trim()).filter(Boolean);
      const org = await organizationsApi.create({
        name: form.name,
        login: form.login,
        password: form.password,
        botId: form.botId || undefined,
        branches: branches.length ? branches : undefined,
        subscriptionType: form.subscriptionType || undefined,
        subscriptionExpiresAt: form.subscriptionExpiresAt
          ? new Date(form.subscriptionExpiresAt).toISOString()
          : undefined,
        autoBlockOnExpiry: form.autoBlockOnExpiry,
        platformUsageDuration: form.platformUsageDuration
          ? parseInt(form.platformUsageDuration, 10)
          : undefined,
      });
      setOrgs((prev) => [org, ...prev]);
      setForm({ name: "", login: "", password: "", botId: "", branchesText: "", subscriptionType: "", subscriptionExpiresAt: "", autoBlockOnExpiry: false, platformUsageDuration: "" });
      setShowAdd(false);
      if (summary) setSummary((s) => s ? { ...s, total: s.total + 1, active: s.active + 1 } : s);
      toast.success(t("organizations.created"));
    } catch (err: any) {
      toast.error(err.response?.data?.error || t("organizations.createFailed"));
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (org: any) => {
    try {
      const updated = await organizationsApi.update(org.id, { isActive: !org.isActive });
      setOrgs((prev) => prev.map((o) => (o.id === org.id ? updated : o)));
    } catch {
      toast.error(t("organizations.updateFailed"));
    }
  };

  const handleDelete = async (org: any) => {
    const ok = await confirm({
      title: t("common.delete"),
      message: t("organizations.deleteConfirmSoft"),
      danger: true,
    });
    if (!ok) return;
    try {
      await organizationsApi.delete(org.id);
      setOrgs((prev) => prev.filter((o) => o.id !== org.id));
      setDeletedOrgs((prev) => [{ ...org, deletedAt: new Date().toISOString(), isActive: false, bot: null }, ...prev]);
      toast.success(t("organizations.deleted"));
    } catch {
      toast.error(t("organizations.deleteFailed"));
    }
  };

  const handleRestore = async (org: any) => {
    try {
      const restored = await organizationsApi.restore(org.id);
      setDeletedOrgs((prev) => prev.filter((o) => o.id !== org.id));
      setOrgs((prev) => [restored, ...prev]);
      toast.success(t("organizations.restored"));
    } catch {
      toast.error(t("organizations.restoreFailed"));
    }
  };

  const startEdit = (org: any) => {
    setEditingOrg(org.id);
    setEditForm({
      name: org.name,
      login: org.login,
      botId: org.bot?.id || "",
      subscriptionType: org.subscriptionType || "",
      subscriptionExpiresAt: org.subscriptionExpiresAt
        ? org.subscriptionExpiresAt.split("T")[0]
        : "",
      autoBlockOnExpiry: org.autoBlockOnExpiry || false,
      platformUsageDuration: org.platformUsageDuration ? String(org.platformUsageDuration) : "",
    });
  };

  const handleSaveEdit = async () => {
    try {
      let updated = await organizationsApi.update(editingOrg!, {
        name: editForm.name,
        login: editForm.login,
        subscriptionType: editForm.subscriptionType || undefined,
        subscriptionExpiresAt: editForm.subscriptionExpiresAt
          ? new Date(editForm.subscriptionExpiresAt).toISOString()
          : undefined,
        autoBlockOnExpiry: editForm.autoBlockOnExpiry,
        platformUsageDuration: editForm.platformUsageDuration
          ? parseInt(editForm.platformUsageDuration, 10)
          : undefined,
      });
      const currentBotId = orgs.find((o) => o.id === editingOrg)?.bot?.id;
      if (editForm.botId && editForm.botId !== currentBotId) {
        updated = await organizationsApi.assignBot(editingOrg!, editForm.botId);
      } else if (!editForm.botId && currentBotId) {
        await organizationsApi.unlinkBot(editingOrg!);
        updated = { ...updated, bot: null };
      }
      setOrgs((prev) => prev.map((o) => (o.id === editingOrg ? updated : o)));
      setEditingOrg(null);
      toast.success(t("organizations.updated"));
    } catch (err: any) {
      toast.error(err.response?.data?.error || t("organizations.updateFailed"));
    }
  };

  const handleAddBranch = async (orgId: string) => {
    if (!newBranchName.trim()) return;
    try {
      const branch = await branchesApi.create({ name: newBranchName.trim(), organizationId: orgId });
      setOrgs((prev) => prev.map((o) => o.id === orgId ? { ...o, branches: [...(o.branches || []), branch] } : o));
      setNewBranchName("");
      toast.success(t("organizations.branchAdded"));
    } catch (err: any) {
      toast.error(err.response?.data?.error || t("organizations.branchAddFailed"));
    }
  };

  const handleDeleteBranch = async (orgId: string, branchId: string) => {
    try {
      await branchesApi.delete(branchId);
      setOrgs((prev) => prev.map((o) => o.id === orgId ? { ...o, branches: o.branches.filter((b: any) => b.id !== branchId) } : o));
      toast.success(t("organizations.branchDeleted"));
    } catch {
      toast.error(t("organizations.branchDeleteFailed"));
    }
  };

  const countUnit = t("organizations.countUnit");

  return (
    <div className="overflow-auto flex-1 p-4 sm:p-6 md:p-8 bg-gray-50 min-h-full">
      {confirmElement}

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("organizations.title")}</h1>
          <p className="text-gray-500 mt-1">{t("organizations.subtitleNew")}</p>
        </div>
        <button
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors text-sm shadow-sm"
          onClick={() => setShowAdd(true)}
        >
          <span className="text-base leading-none">+</span>
          {t("organizations.addOrg")}
        </button>
      </div>

      {/* Summary cards — 3 cols */}
      {summary && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
              {t("organizations.summaryTotalLabel")}
            </p>
            <p className="text-3xl font-black text-gray-900">
              {summary.total}{countUnit ? <span className="text-xl font-bold ml-1">{countUnit}</span> : null}
            </p>
          </div>
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
              {t("organizations.summaryActiveLabel")}
            </p>
            <p className="text-3xl font-black text-emerald-500">
              {summary.active}{countUnit ? <span className="text-xl font-bold ml-1">{countUnit}</span> : null}
            </p>
          </div>
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
              {t("organizations.summaryExpiredLabel")}
            </p>
            <p className="text-3xl font-black text-red-500">
              {summary.expired}{countUnit ? <span className="text-xl font-bold ml-1">{countUnit}</span> : null}
            </p>
          </div>
        </div>
      )}

      {/* Add org modal */}
      {showAdd && (
        <>
          <div className="fixed inset-0 z-[200] bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="fixed inset-0 z-[201] flex items-center justify-center p-4 pointer-events-none">
            <div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg pointer-events-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-5">
                <h2 className="text-xl font-bold text-gray-900">{t("organizations.createModalTitle")}</h2>
                <button
                  onClick={() => setShowAdd(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 text-xl leading-none"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleAdd}>
                <div className="px-6 space-y-4">
                  {/* Org name */}
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                      {t("organizations.fieldOrgName")}
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      className="input"
                      placeholder={t("organizations.fieldOrgNamePlaceholder")}
                      required
                      autoFocus
                    />
                  </div>

                  {/* Login + Password */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        {t("common.login")}
                      </label>
                      <input type="text" value={form.login} onChange={(e) => setForm((f) => ({ ...f, login: e.target.value }))} className="input" required />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        {t("common.password")}
                      </label>
                      <input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} className="input" required minLength={6} />
                    </div>
                  </div>

                  {/* Subscription type + expiry */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        {t("organizations.fieldSubType")}
                      </label>
                      <select value={form.subscriptionType} onChange={(e) => setForm((f) => ({ ...f, subscriptionType: e.target.value }))} className="input">
                        <option value="">{t("organizations.subscriptionNone")}</option>
                        <option value="trial">{t("organizations.subscriptionTrial")}</option>
                        <option value="monthly">{t("organizations.subscriptionMonthly")}</option>
                        <option value="quarterly">{t("organizations.subscriptionQuarterly")}</option>
                        <option value="yearly">{t("organizations.subscriptionYearly")}</option>
                        <option value="custom">{t("organizations.subscriptionCustom")}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        {t("organizations.fieldSubExpiry")}
                      </label>
                      <input type="date" value={form.subscriptionExpiresAt} onChange={(e) => setForm((f) => ({ ...f, subscriptionExpiresAt: e.target.value }))} className="input" />
                    </div>
                  </div>

                  {/* Bot + branches (collapsed in a subtle row) */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        {t("organizations.assignBot")}
                      </label>
                      <select value={form.botId} onChange={(e) => setForm((f) => ({ ...f, botId: e.target.value }))} className="input">
                        <option value="">{t("organizations.noBot")}</option>
                        {unassignedBots.map((b: any) => (
                          <option key={b.id} value={b.id}>{b.name} (@{b.username})</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        {t("organizations.branches")}
                      </label>
                      <input type="text" value={form.branchesText} onChange={(e) => setForm((f) => ({ ...f, branchesText: e.target.value }))} className="input" placeholder={t("organizations.branchesPlaceholder")} />
                    </div>
                  </div>

                  {/* Info box */}
                  <div className="flex gap-3 bg-blue-50 border border-blue-100 rounded-xl p-3.5">
                    <svg className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                    </svg>
                    <p className="text-sm text-blue-700 leading-snug">{t("organizations.autoBlockInfo")}</p>
                  </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between px-6 py-5 mt-2">
                  <button
                    type="button"
                    onClick={() => setShowAdd(false)}
                    className="text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    {t("common.cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={adding}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition-colors"
                  >
                    {adding ? t("common.creating") : t("organizations.saveAndActivate")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Edit org modal */}
      {editingOrg && (
        <>
          <div className="fixed inset-0 z-[200] bg-black/40" onClick={() => setEditingOrg(null)} />
          <div className="fixed inset-0 z-[201] flex items-center justify-center p-4 pointer-events-none">
            <div
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg pointer-events-auto max-h-[90vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-5 flex-shrink-0">
                <h2 className="text-xl font-bold text-gray-900">
                  {t("organizations.editModalTitle")}: {orgs.find((o) => o.id === editingOrg)?.name}
                </h2>
                <button
                  onClick={() => setEditingOrg(null)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400 text-xl leading-none"
                >
                  &times;
                </button>
              </div>

              <div className="overflow-y-auto flex-1 px-6 space-y-4">
                {/* Name + Login */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">{t("common.name")}</label>
                    <input type="text" value={editForm.name} onChange={(e) => setEditForm((f: any) => ({ ...f, name: e.target.value }))} className="input" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">{t("common.login")}</label>
                    <input type="text" value={editForm.login} onChange={(e) => setEditForm((f: any) => ({ ...f, login: e.target.value }))} className="input" />
                  </div>
                </div>

                {/* Subscription type + expiry */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">{t("organizations.fieldSubType")}</label>
                    <select value={editForm.subscriptionType} onChange={(e) => setEditForm((f: any) => ({ ...f, subscriptionType: e.target.value }))} className="input">
                      <option value="">{t("organizations.subscriptionNone")}</option>
                      <option value="trial">{t("organizations.subscriptionTrial")}</option>
                      <option value="monthly">{t("organizations.subscriptionMonthly")}</option>
                      <option value="quarterly">{t("organizations.subscriptionQuarterly")}</option>
                      <option value="yearly">{t("organizations.subscriptionYearly")}</option>
                      <option value="custom">{t("organizations.subscriptionCustom")}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">{t("organizations.fieldSubExpiry")}</label>
                    <input type="date" value={editForm.subscriptionExpiresAt} onChange={(e) => setEditForm((f: any) => ({ ...f, subscriptionExpiresAt: e.target.value }))} className="input" />
                  </div>
                </div>

                {/* Duration + auto-block */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">{t("organizations.platformUsageDuration")}</label>
                    <input type="number" min={0} value={editForm.platformUsageDuration} onChange={(e) => setEditForm((f: any) => ({ ...f, platformUsageDuration: e.target.value }))} className="input" placeholder="30" />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="flex items-center gap-2 cursor-pointer text-sm">
                      <input type="checkbox" checked={editForm.autoBlockOnExpiry} onChange={(e) => setEditForm((f: any) => ({ ...f, autoBlockOnExpiry: e.target.checked }))} className="w-4 h-4 rounded border-gray-300" />
                      <span className="text-gray-700">{t("organizations.autoBlockOnExpiry")}</span>
                    </label>
                  </div>
                </div>

                {/* Bot */}
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">{t("organizations.assignBot")}</label>
                  <select value={editForm.botId} onChange={(e) => setEditForm((f: any) => ({ ...f, botId: e.target.value }))} className="input">
                    <option value="">{t("organizations.noBot")}</option>
                    {unassignedBots.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.name} (@{b.username})</option>
                    ))}
                  </select>
                </div>

                {/* Branches */}
                {(() => {
                  const org = orgs.find((o) => o.id === editingOrg);
                  if (!org) return null;
                  return (
                    <div className="border-t border-gray-100 pt-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="block text-xs font-bold text-gray-400 uppercase tracking-widest">{t("organizations.branches")} ({org.branches?.length || 0})</span>
                        <button onClick={() => setBranchOrgId(branchOrgId === org.id ? null : org.id)} className="text-xs text-blue-500 hover:underline">
                          {branchOrgId === org.id ? t("common.close") : t("common.manage")}
                        </button>
                      </div>
                      {org.branches?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {org.branches.map((b: any) => (
                            <span key={b.id} className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs ${b.isActive ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-500"}`}>
                              {b.name}
                              {branchOrgId === org.id && (
                                <button onClick={() => handleDeleteBranch(org.id, b.id)} className="ml-0.5 text-red-400 hover:text-red-600">×</button>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                      {branchOrgId === org.id && (
                        <div className="flex gap-2">
                          <input type="text" value={newBranchName} onChange={(e) => setNewBranchName(e.target.value)} className="input text-sm flex-1" placeholder={t("organizations.branchNamePlaceholder")} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddBranch(org.id); } }} />
                          <button onClick={() => handleAddBranch(org.id)} className="btn-primary text-sm">{t("common.add")}</button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Info box */}
                <div className="flex gap-3 bg-blue-50 border border-blue-100 rounded-xl p-3.5">
                  <svg className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                  </svg>
                  <p className="text-sm text-blue-700 leading-snug">{t("organizations.autoBlockInfo")}</p>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between px-6 py-5 flex-shrink-0">
                <button
                  onClick={() => setEditingOrg(null)}
                  className="text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors"
                >
                  {t("common.cancel")}
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition-colors"
                >
                  {t("common.save")}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Org list */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-16 text-gray-400">{t("common.loading")}</div>
        ) : orgs.length === 0 ? (
          <div className="text-center py-16 text-gray-400">{t("organizations.noOrgs")}</div>
        ) : (
          orgs.map((org) => {
            const isExpiredSub = org.subscriptionExpiresAt && new Date(org.subscriptionExpiresAt) < new Date();
            const isExpired = !org.isActive || isExpiredSub;
            const cardBg = isExpired ? "bg-red-50 border-red-100" : "bg-white border-gray-100";
            const iconBg = isExpired ? "bg-red-100 text-red-400" : "bg-gray-100 text-gray-400";

            // Progress bar
            let remainDays = 0;
            let progressPct = 0;
            if (org.subscriptionExpiresAt) {
              const remainMs = new Date(org.subscriptionExpiresAt).getTime() - Date.now();
              remainDays = Math.max(0, Math.ceil(remainMs / 86400000));
              if (org.platformUsageDuration) {
                progressPct = Math.max(0, Math.min(100, (remainDays / org.platformUsageDuration) * 100));
              } else {
                progressPct = isExpired ? 100 : 60;
              }
            }

            return (
              <div key={org.id} className={`border rounded-2xl shadow-sm p-5 ${cardBg}`}>
                <div className="flex items-center gap-4">
                  {/* Building icon */}
                  <div className={`flex-shrink-0 w-14 h-14 rounded-xl flex items-center justify-center ${iconBg}`}>
                    <BuildingIcon className="w-7 h-7" />
                  </div>

                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-bold text-gray-900">{org.name}</h3>
                      {isExpired ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-red-100 text-red-600 border border-red-200">
                          {t("organizations.statusExpired")}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-bold bg-green-50 text-green-600 border border-green-200">
                          {t("organizations.statusActive")}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-400 mt-0.5">
                      {t("organizations.createdDate")}: {formatOrgDate(org.createdAt, lang)}
                    </p>
                    {org.bot && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        {org.bot.name} <span className="text-gray-300">@{org.bot.username}</span>
                      </p>
                    )}
                  </div>

                  {/* Icon actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => startEdit(org)}
                      className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title={t("common.edit")}
                    >
                      <PencilIcon />
                    </button>
                    {isExpired ? (
                      <button
                        onClick={() => handleDelete(org)}
                        className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title={t("common.delete")}
                      >
                        <TrashIcon />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleToggle(org)}
                        className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 hover:text-orange-500 hover:bg-orange-50 transition-colors"
                        title={t("common.deactivate")}
                      >
                        <PowerIcon />
                      </button>
                    )}
                  </div>

                  {/* Primary action button */}
                  {isExpired ? (
                    <button
                      onClick={() => handleToggle(org)}
                      className="flex-shrink-0 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors"
                    >
                      {t("organizations.activatePay")}
                    </button>
                  ) : (
                    <button
                      onClick={() => startEdit(org)}
                      className="flex-shrink-0 bg-gray-900 hover:bg-gray-800 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors"
                    >
                      {t("organizations.extendSubscription")}
                    </button>
                  )}
                </div>

                {/* Progress bar + subscription text */}
                {org.subscriptionExpiresAt && (
                  <div className="mt-4">
                    <div className="h-2 rounded-full overflow-hidden bg-gray-200">
                      {isExpired ? (
                        <div className="h-full w-full bg-red-500 rounded-full" />
                      ) : (
                        <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                      )}
                    </div>
                    <p className={`text-xs font-semibold mt-1.5 ${isExpired ? "text-red-500" : "text-blue-600"}`}>
                      {isExpired ? (
                        <>
                          <span className="text-gray-400 font-medium">{t("organizations.autoStopped")}:</span>{" "}
                          <span className="font-bold">{formatOrgDate(org.subscriptionExpiresAt, lang, true)}</span>
                        </>
                      ) : (
                        <>
                          <span className="text-gray-400 font-medium">{t("organizations.subscriptionEndsIn")}:</span>{" "}
                          <span className="font-bold text-blue-600">{remainDays} {t("organizations.daysLeft")}</span>{" "}
                          <span className="text-gray-400 font-medium">({formatOrgDate(org.subscriptionExpiresAt, lang, true)})</span>
                        </>
                      )}
                    </p>
                  </div>
                )}

                {/* Branches (collapsed by default) */}
                {(org.branches?.length > 0 || branchOrgId === org.id) && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-medium text-gray-500">{t("organizations.branches")} ({org.branches?.length || 0})</span>
                      <button onClick={() => setBranchOrgId(branchOrgId === org.id ? null : org.id)} className="text-xs text-blue-500 hover:underline">
                        {branchOrgId === org.id ? t("common.close") : t("common.manage")}
                      </button>
                    </div>
                    {org.branches?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {org.branches.map((b: any) => (
                          <span key={b.id} className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs ${b.isActive ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-500"}`}>
                            {b.name}
                            {branchOrgId === org.id && (
                              <button onClick={() => handleDeleteBranch(org.id, b.id)} className="ml-0.5 text-red-400 hover:text-red-600">×</button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                    {branchOrgId === org.id && (
                      <div className="flex gap-2 mt-2">
                        <input type="text" value={newBranchName} onChange={(e) => setNewBranchName(e.target.value)} className="input text-sm flex-1" placeholder={t("organizations.branchNamePlaceholder")} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAddBranch(org.id); } }} />
                        <button onClick={() => handleAddBranch(org.id)} className="btn-primary text-sm">{t("common.add")}</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Deleted organizations */}
      <div className="mt-8">
        <button
          onClick={() => setShowDeleted((v) => !v)}
          className="flex items-center gap-2 text-sm font-medium text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className={`w-4 h-4 transition-transform ${showDeleted ? "rotate-90" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          {t("organizations.deletedOrgs")}
          {deletedOrgs.length > 0 && (
            <span className="ml-1 bg-gray-100 text-gray-500 text-xs font-semibold px-2 py-0.5 rounded-full">{deletedOrgs.length}</span>
          )}
        </button>
        {showDeleted && (
          <div className="mt-3 space-y-2">
            {deletedOrgs.length === 0 ? (
              <p className="text-sm text-gray-400 py-4 text-center">{t("organizations.noDeletedOrgs")}</p>
            ) : (
              deletedOrgs.map((org) => (
                <div key={org.id} className="bg-white border border-gray-100 rounded-xl p-4 opacity-60 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-700 truncate">{org.name}</p>
                    <p className="text-xs text-gray-400">{org.login}</p>
                    {org.deletedAt && (
                      <p className="text-xs text-gray-400 mt-0.5">
                        {t("organizations.deletedAt")}: {format(new Date(org.deletedAt), "MMM d, yyyy")}
                      </p>
                    )}
                  </div>
                  <button onClick={() => handleRestore(org)} className="flex-shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium text-green-700 bg-green-50 hover:bg-green-100 transition-colors">
                    {t("organizations.restore")}
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
