import React, { useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../api";
import { useT } from "../i18n";
import toast from "react-hot-toast";

export const RegisterPage: React.FC = () => {
  const { t } = useT();
  const [orgName, setOrgName] = useState("");
  const [adminName, setAdminName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error(t("register.passwordMismatch"));
      return;
    }

    setLoading(true);
    try {
      const data = await authApi.register({ orgName, adminName, email, password });
      localStorage.setItem("token", data.token);
      window.location.href = "/";
    } catch (err: any) {
      toast.error(err.response?.data?.error || t("register.failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-block bg-white px-4 py-2 mb-4">
            <img
              src="/logo.png"
              alt="HR Base"
              className="h-16 sm:h-24 object-cover w-48 sm:w-64"
            />
          </div>
        </div>
        <div className="card p-5 sm:p-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">
            {t("register.title")}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">{t("register.orgName")}</label>
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="input"
                placeholder={t("register.orgNamePlaceholder")}
                required
              />
            </div>
            <div>
              <label className="label">{t("register.adminName")}</label>
              <input
                type="text"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="input"
                placeholder={t("register.adminNamePlaceholder")}
                required
              />
            </div>
            <div>
              <label className="label">{t("register.email")}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder={t("register.emailPlaceholder")}
                required
              />
            </div>
            <div>
              <label className="label">{t("register.password")}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder={t("register.passwordPlaceholder")}
                required
              />
            </div>
            <div>
              <label className="label">{t("register.confirmPassword")}</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input"
                placeholder={t("register.confirmPasswordPlaceholder")}
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2"
            >
              {loading ? t("register.creating") : t("register.createAccount")}
            </button>
          </form>
          <p className="text-sm text-center text-gray-500 mt-6">
            {t("register.alreadyHaveAccount")}{" "}
            <Link to="/login" className="text-blue-600 hover:underline font-medium">
              {t("register.signIn")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
