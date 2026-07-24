import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Sparkles } from "lucide-react";
import AppShell from "../components/AppShell";
import { createJob } from "../api/resources";
import { extractErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import { Spinner } from "../components/Loading";

export default function CreateJob() {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({
    title: "",
    department: "",
    location: "",
    employment_type: "Full-time",
    min_experience: 0,
    description: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 2) e.title = "Give this role a title.";
    if (form.description.trim().length < 20)
      e.description = "Add a fuller job description (at least 20 characters) so the NLP pipeline has enough to work with.";
    if (form.min_experience < 0) e.min_experience = "Can't be negative.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await createJob({ ...form, min_experience: Number(form.min_experience) });
      toast.success(`"${res.data.title}" was created with ${res.data.required_skills.length} skills detected.`);
      navigate(`/jobs/${res.data.id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-8 py-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-ink/50 hover:text-ink mb-6 transition-colors"
        >
          <ArrowLeft size={15} /> Back
        </button>

        <h1 className="font-display text-2xl font-semibold text-ink mb-1.5">New job posting</h1>
        <p className="text-sm text-ink/50 mb-7">
          Paste in the full job description — the NLP pipeline will automatically extract the required skills
          used to rank incoming resumes.
        </p>

        <motion.form
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          onSubmit={handleSubmit}
          noValidate
          className="bg-white rounded-2xl border border-black/5 shadow-card p-6 space-y-5"
        >
          <div>
            <label className="block text-sm font-medium text-ink/80 mb-1.5">Job title</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Senior Backend Engineer"
              className={`w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-colors ${
                errors.title ? "border-rejected/50 bg-rejected/5" : "border-black/10 focus:border-signal"
              }`}
            />
            {errors.title && <p className="text-xs text-rejected mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink/80 mb-1.5">Department</label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="Engineering"
                className="w-full px-3.5 py-2.5 rounded-lg border border-black/10 focus:border-signal text-sm outline-none transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink/80 mb-1.5">Location</label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Bengaluru, India / Remote"
                className="w-full px-3.5 py-2.5 rounded-lg border border-black/10 focus:border-signal text-sm outline-none transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink/80 mb-1.5">Employment type</label>
              <select
                value={form.employment_type}
                onChange={(e) => setForm({ ...form, employment_type: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-black/10 focus:border-signal text-sm outline-none transition-colors bg-white"
              >
                {["Full-time", "Part-time", "Contract", "Internship"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink/80 mb-1.5">Minimum experience (years)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.min_experience}
                onChange={(e) => setForm({ ...form, min_experience: e.target.value })}
                className={`w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-colors ${
                  errors.min_experience ? "border-rejected/50 bg-rejected/5" : "border-black/10 focus:border-signal"
                }`}
              />
              {errors.min_experience && <p className="text-xs text-rejected mt-1">{errors.min_experience}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink/80 mb-1.5">Full job description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={10}
              placeholder="Describe the role, responsibilities, and required skills in as much detail as possible..."
              className={`w-full px-3.5 py-2.5 rounded-lg border text-sm outline-none transition-colors resize-y ${
                errors.description ? "border-rejected/50 bg-rejected/5" : "border-black/10 focus:border-signal"
              }`}
            />
            <div className="flex items-center justify-between mt-1.5">
              {errors.description ? (
                <p className="text-xs text-rejected">{errors.description}</p>
              ) : (
                <p className="text-xs text-ink/40 flex items-center gap-1">
                  <Sparkles size={12} /> Skills are auto-detected from this text via the NLP pipeline
                </p>
              )}
              <p className="text-xs text-ink/30 font-mono-num">{form.description.length} chars</p>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 bg-ink text-white font-medium py-2.5 rounded-lg hover:bg-ink-light transition-colors disabled:opacity-60"
          >
            {submitting ? <Spinner size={18} /> : "Create job posting"}
          </button>
        </motion.form>
      </div>
    </AppShell>
  );
}
