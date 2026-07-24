import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ScanFace, Mail, Lock, User, Building2, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "../components/Loading";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", company: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const validate = () => {
    const e = {};
    if (form.full_name.trim().length < 2) e.full_name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Enter a valid email address.";
    if (form.password.length < 6) e.password = "Password must be at least 6 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;
    setSubmitting(true);
    const res = await register(form);
    setSubmitting(false);
    if (res.ok) {
      navigate("/dashboard");
    } else {
      setServerError(res.error);
    }
  };

  const field = (name) => ({
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink px-4 relative overflow-hidden py-10">
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-signal/20 blur-3xl" />
      <div className="absolute -bottom-40 -right-20 w-80 h-80 rounded-full bg-signal/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative w-full max-w-md bg-white rounded-2xl shadow-popover p-8"
      >
        <div className="flex items-center gap-2.5 mb-8">
          <div className="w-9 h-9 rounded-lg bg-signal flex items-center justify-center">
            <ScanFace className="w-5 h-5 text-ink" />
          </div>
          <span className="font-display font-semibold text-xl">ScreenIQ</span>
        </div>

        <h1 className="font-display text-2xl font-semibold text-ink mb-1.5">Create your HR account</h1>
        <p className="text-sm text-ink/55 mb-7">Start screening resumes with AI-powered ranking.</p>

        {serverError && (
          <div className="mb-5 px-4 py-3 rounded-lg bg-rejected/10 border border-rejected/20 text-rejected text-sm animate-fade-in">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink/80 mb-1.5">Full name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/35" />
              <input
                {...field("full_name")}
                placeholder="Priya Sharma"
                className={`w-full pl-10 pr-4 py-2.5 rounded-lg border text-sm outline-none transition-colors ${
                  errors.full_name ? "border-rejected/50 bg-rejected/5" : "border-black/10 focus:border-signal"
                }`}
              />
            </div>
            {errors.full_name && <p className="text-xs text-rejected mt-1">{errors.full_name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-ink/80 mb-1.5">Work email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/35" />
              <input
                type="email"
                {...field("email")}
                placeholder="you@company.com"
                className={`w-full pl-10 pr-4 py-2.5 rounded-lg border text-sm outline-none transition-colors ${
                  errors.email ? "border-rejected/50 bg-rejected/5" : "border-black/10 focus:border-signal"
                }`}
              />
            </div>
            {errors.email && <p className="text-xs text-rejected mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-ink/80 mb-1.5">Company (optional)</label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/35" />
              <input
                {...field("company")}
                placeholder="TechCorp"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-black/10 focus:border-signal text-sm outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink/80 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/35" />
              <input
                type="password"
                {...field("password")}
                placeholder="At least 6 characters"
                className={`w-full pl-10 pr-4 py-2.5 rounded-lg border text-sm outline-none transition-colors ${
                  errors.password ? "border-rejected/50 bg-rejected/5" : "border-black/10 focus:border-signal"
                }`}
              />
            </div>
            {errors.password && <p className="text-xs text-rejected mt-1">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 bg-ink text-white font-medium py-2.5 rounded-lg hover:bg-ink-light transition-colors disabled:opacity-60 mt-2"
          >
            {submitting ? <Spinner size={18} /> : <>Create account <ArrowRight size={16} /></>}
          </button>
        </form>

        <p className="text-sm text-ink/55 text-center mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-signal-dark font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
