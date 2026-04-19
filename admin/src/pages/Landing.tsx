import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/auth";
import { demoRequestsApi } from "../api";
import toast from "react-hot-toast";

type Modal = "login" | null;

export const LandingPage: React.FC = () => {
  const [activeModal, setActiveModal] = useState<Modal>(null);
  const navigate = useNavigate();
  const { admin } = useAuthStore();

  // Already logged in → go to dashboard
  useEffect(() => {
    if (admin) navigate("/", { replace: true });
  }, [admin, navigate]);

  // Lock body scroll when modal open
  useEffect(() => {
    document.body.style.overflow = activeModal ? "hidden" : "auto";
    return () => { document.body.style.overflow = "auto"; };
  }, [activeModal]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveModal(null);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div className="bg-white text-slate-900 scroll-smooth">
      <Nav onLogin={() => setActiveModal("login")} />
      <HeroSection onLogin={() => setActiveModal("login")} />
      <FeaturesSection />
      <ContactSection />
      <Footer />

      {activeModal === "login" && (
        <LoginModal onClose={() => setActiveModal(null)} />
      )}
    </div>
  );
};

/* ── Nav ──────────────────────────────────────────────────────────────── */
const Nav: React.FC<{ onLogin: () => void }> = ({ onLogin }) => (
  <nav
    className="fixed w-full z-50 top-0"
    style={{ background: "rgba(255,255,255,0.85)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(226,232,240,0.8)" }}
  >
    <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="bg-blue-600 p-2 rounded-lg">
          <i className="fa-solid fa-users-gear text-white text-xl" />
        </div>
        <span className="text-xl font-bold tracking-tight">HR <span className="text-blue-600">BASE</span></span>
      </div>

      <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
        <a href="#features" className="hover:text-blue-600 transition">Imkoniyatlar</a>
        <a href="#how-it-works" className="hover:text-blue-600 transition">Qanday ishlaydi?</a>
        <a href="#contact" className="hover:text-blue-600 transition">Aloqa</a>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={onLogin}
          className="bg-blue-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition"
          style={{ boxShadow: "0 8px 20px rgba(59,130,246,0.3)" }}
        >
          Kirish
        </button>
      </div>
    </div>
  </nav>
);

/* ── Hero ─────────────────────────────────────────────────────────────── */
const HeroSection: React.FC<{ onLogin: () => void }> = ({ onLogin }) => (
  <section
    className="pt-40 pb-20"
    style={{ background: "radial-gradient(circle at top right, #e0e7ff 0%, #ffffff 50%)" }}
  >
    <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-2 gap-12 items-center">
      <div>
        <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 px-3 py-1 rounded-full mb-6">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
          </span>
          <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">
            Yangi: Avtomatik Timeline funksiyasi
          </span>
        </div>
        <h1 className="text-5xl md:text-6xl font-extrabold leading-tight mb-6">
          Kadrlar boshqaruvini <span className="text-blue-600">aqlli</span> qiling.
        </h1>
        <p className="text-lg text-slate-600 mb-8 leading-relaxed max-w-lg">
          Nomzodlarni saralashdan to ishga olishgacha bo'lgan barcha jarayonlarni bir joyda boshqaring.
          HR Base bilan samaradorlik 2 barobar ortadi.
        </p>
        <div className="flex flex-wrap gap-4">
          <a
            href="#contact"
            className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-bold hover:bg-slate-800 transition"
            style={{ boxShadow: "0 12px 32px rgba(15,23,42,0.18)" }}
          >
            Demo so'rovi
          </a>
          <button
            onClick={onLogin}
            className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-700 transition"
            style={{ boxShadow: "0 12px 32px rgba(59,130,246,0.25)" }}
          >
            Tizimga kirish
          </button>
          <div className="flex items-center gap-4 px-4">
            <div className="flex -space-x-2">
              {["AK", "SB", "MO"].map((init, i) => (
                <div
                  key={i}
                  className="w-10 h-10 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold"
                  style={{ background: ["#cbd5e1", "#94a3b8", "#64748b"][i], color: i === 2 ? "#fff" : "#334155" }}
                >
                  {init}
                </div>
              ))}
            </div>
            <p className="text-xs font-medium text-slate-500">500+ HR menejerlar tanlovi</p>
          </div>
        </div>
      </div>

      <div className="relative">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-4 relative z-10">
          <div className="rounded-2xl w-full overflow-hidden bg-slate-50 border border-slate-100">
            {/* Fake dashboard preview */}
            <div className="flex h-8 bg-white border-b border-slate-100 items-center px-4 gap-2">
              {["bg-red-400","bg-yellow-400","bg-green-400"].map(c => (
                <div key={c} className={`w-2.5 h-2.5 rounded-full ${c}`} />
              ))}
              <div className="ml-2 h-4 w-32 bg-slate-100 rounded-full" />
            </div>
            <div className="flex">
              <div className="w-14 bg-slate-50 border-r border-slate-100 flex flex-col items-center gap-3 py-4 h-48">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className={`w-8 h-8 rounded-xl ${i === 0 ? "bg-blue-600" : "bg-slate-100"}`} />
                ))}
              </div>
              <div className="flex-1 p-3 space-y-2">
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {["bg-blue-50","bg-emerald-50","bg-amber-50"].map((bg, i) => (
                    <div key={i} className={`${bg} rounded-xl p-2`}>
                      <div className="h-2 w-8 bg-current opacity-20 rounded mb-1" />
                      <div className="h-4 w-6 bg-current opacity-30 rounded font-bold text-xs" />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="bg-white border border-slate-100 rounded-lg p-1.5">
                      <div className="w-6 h-6 rounded-full bg-slate-200 mb-1" />
                      <div className="h-1.5 w-full bg-slate-100 rounded" />
                      <div className="h-1.5 w-3/4 bg-slate-100 rounded mt-0.5" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div
          className="absolute -bottom-6 -right-6 bg-blue-600 text-white p-6 rounded-3xl z-20 hidden md:block"
          style={{ boxShadow: "0 12px 40px rgba(59,130,246,0.4)" }}
        >
          <p className="text-2xl font-bold">98%</p>
          <p className="text-[10px] opacity-80 uppercase font-bold tracking-widest">Muvaffaqiyatli intervyular</p>
        </div>
      </div>
    </div>
  </section>
);

/* ── Features ─────────────────────────────────────────────────────────── */
const features = [
  {
    icon: "fa-solid fa-timeline",
    bg: "bg-blue-50",
    color: "text-blue-600",
    title: "Interaktiv Timeline",
    desc: "Har bir nomzodning ishga kirish jarayonini statuslar orqali vizual kuzating. Ariza qabulidan to ishga olishgacha bo'lgan yo'lni boshqaring.",
  },
  {
    icon: "fa-solid fa-calendar-check",
    bg: "bg-indigo-50",
    color: "text-indigo-600",
    title: "Uchrashuvlar Taqvimga",
    desc: "Suhbat va intervyularni bir tugma orqali belgilang. Nomzodga Telegram va Email orqali bildirishnomalar yuboring.",
  },
  {
    icon: "fa-solid fa-layer-group",
    bg: "bg-emerald-50",
    color: "text-emerald-600",
    title: "Anketalarni Bo'limlash",
    desc: "Savollarni mantiqiy guruhlarga (shaxsiy, tajriba, texnik) ajrating. Ma'lumotlarni tartibli va tezkor tahlil qiling.",
  },
];

const FeaturesSection: React.FC = () => (
  <section id="features" className="py-24 bg-slate-50">
    <div className="max-w-7xl mx-auto px-6">
      <div className="text-center max-w-2xl mx-auto mb-16">
        <h2 className="text-3xl font-bold mb-4">Platforma Imkoniyatlari</h2>
        <p className="text-slate-500">HR mutaxassislari uchun maxsus ishlab chiqilgan vositalar to'plami.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-8">
        {features.map((f) => (
          <div
            key={f.title}
            className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm cursor-default"
            style={{ transition: "transform 0.3s ease, box-shadow 0.3s ease" }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLDivElement).style.transform = "translateY(-5px)";
              (e.currentTarget as HTMLDivElement).style.boxShadow = "0 16px 40px rgba(0,0,0,0.08)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLDivElement).style.transform = "";
              (e.currentTarget as HTMLDivElement).style.boxShadow = "";
            }}
          >
            <div className={`w-12 h-12 ${f.bg} ${f.color} rounded-2xl flex items-center justify-center mb-6 text-xl`}>
              <i className={f.icon} />
            </div>
            <h3 className="text-xl font-bold mb-3">{f.title}</h3>
            <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

/* ── Contact / Demo form ──────────────────────────────────────────────── */
const ContactSection: React.FC = () => {
  const [form, setForm] = useState({ name: "", phone: "", company: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await demoRequestsApi.submit(form);
      toast.success("Arizangiz qabul qilindi! Tez orada bog'lanamiz.");
      setForm({ name: "", phone: "", company: "" });
    } catch {
      toast.error("Xato yuz berdi. Qayta urinib ko'ring.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-24">
      <div className="max-w-4xl mx-auto px-6">
        <div className="bg-slate-900 rounded-[3rem] p-8 md:p-16 relative overflow-hidden shadow-2xl">
          <div className="relative z-10">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">Demo so'rovini yuboring</h2>
              <p className="text-slate-400">Bizning mutaxassislar siz bilan bog'lanib platformani ko'rsatib berishadi.</p>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Ismingiz</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Asilbek Kamolov"
                  required
                  className="w-full bg-slate-800 border-none rounded-2xl p-4 text-white placeholder:text-slate-600 outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Telefon raqam</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  placeholder="+998"
                  required
                  className="w-full bg-slate-800 border-none rounded-2xl p-4 text-white placeholder:text-slate-600 outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>
              <div className="col-span-1 md:col-span-2 space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Kompaniya nomi</label>
                <input
                  type="text"
                  value={form.company}
                  onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                  placeholder="HR Global LLC"
                  required
                  className="w-full bg-slate-800 border-none rounded-2xl p-4 text-white placeholder:text-slate-600 outline-none focus:ring-2 focus:ring-blue-500 transition"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="col-span-1 md:col-span-2 bg-blue-600 text-white py-5 rounded-2xl font-bold text-lg hover:bg-blue-700 transition disabled:opacity-60"
                style={{ boxShadow: "0 8px 32px rgba(59,130,246,0.3)" }}
              >
                {submitting ? "Yuborilmoqda…" : "Ariza qoldirish"}
              </button>
            </form>
          </div>
          <div className="absolute -top-24 -left-24 w-64 h-64 rounded-full blur-3xl" style={{ background: "rgba(59,130,246,0.15)" }} />
          <div className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full blur-3xl" style={{ background: "rgba(99,102,241,0.15)" }} />
        </div>
      </div>
    </section>
  );
};

/* ── Footer ───────────────────────────────────────────────────────────── */
const Footer: React.FC = () => (
  <footer className="py-12 border-t border-slate-100">
    <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
      <div className="flex items-center gap-2">
        <div className="bg-blue-600 p-1.5 rounded-md">
          <i className="fa-solid fa-users-gear text-white text-xs" />
        </div>
        <span className="text-lg font-bold">HR <span className="text-blue-600">BASE</span></span>
      </div>
      <p className="text-slate-500 text-sm">© 2026 HR Base Platform. Barcha huquqlar himoyalangan.</p>
      <div className="flex gap-4">
        <a href="#" className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition">
          <i className="fa-brands fa-telegram" />
        </a>
        <a href="#" className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition">
          <i className="fa-brands fa-linkedin" />
        </a>
      </div>
    </div>
  </footer>
);

/* ── Modal wrapper ────────────────────────────────────────────────────── */
const ModalBackdrop: React.FC<{ onClose: () => void; children: React.ReactNode }> = ({ onClose, children }) => (
  <div
    className="fixed inset-0 z-[100] flex items-center justify-center p-6"
    style={{ background: "rgba(15,23,42,0.7)", backdropFilter: "blur(8px)" }}
    onClick={onClose}
  >
    <div onClick={e => e.stopPropagation()}>{children}</div>
  </div>
);

/* ── Login Modal ──────────────────────────────────────────────────────── */
const LoginModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [loginValue, setLoginValue] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(loginValue, password);
      navigate("/");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Login yoki parol noto'g'ri");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl p-10 relative">
        <button onClick={onClose} className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition">
          <i className="fa-solid fa-xmark text-xl" />
        </button>
        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold text-slate-900 mb-2">Xush kelibsiz!</h3>
          <p className="text-sm text-slate-500">Platformaga kirish uchun ma'lumotlaringizni kiriting.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Login</label>
            <input
              type="text"
              value={loginValue}
              onChange={e => setLoginValue(e.target.value)}
              placeholder="Username yoki email"
              required
              className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Parol</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition mt-4 disabled:opacity-60"
            style={{ boxShadow: "0 8px 20px rgba(59,130,246,0.25)" }}
          >
            {loading ? "Kirish…" : "Tizimga kirish"}
          </button>
        </form>
      </div>
    </ModalBackdrop>
  );
};
