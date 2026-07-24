import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, Mail, Phone, GraduationCap, Briefcase, CheckCircle2, XCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import AppShell from "../components/AppShell";
import ScoreRing from "../components/ScoreRing";
import StatusBadge from "../components/StatusBadge";
import { FullPageLoader, Spinner } from "../components/Loading";
import { getResume, updateResumeStatus } from "../api/resources";
import { extractErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";

const STATUS_ACTIONS = [
  { value: "Shortlisted", label: "Shortlist", color: "shortlisted" },
  { value: "Under Review", label: "Keep in review", color: "review" },
  { value: "Rejected", label: "Reject", color: "rejected" },
];

export default function CandidateDetail() {
  const { resumeId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [updating, setUpdating] = useState(false);

  const load = () => {
    setLoading(true);
    getResume(resumeId)
      .then((res) => {
        setResume(res.data);
        setNotes(res.data.screening?.hr_notes || "");
      })
      .catch(() => toast.error("Couldn't load this candidate."))
      .finally(() => setLoading(false));
  };

  useEffect(load, [resumeId]);

  const handleStatusChange = async (status) => {
    setUpdating(true);
    try {
      const res = await updateResumeStatus(resumeId, { status, hr_notes: notes });
      setResume(res.data);
      toast.success(`Marked as ${status}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  if (loading || !resume) return <FullPageLoader message="Loading candidate profile..." />;

  const s = resume.screening;
  const breakdown = s
    ? [
        { name: "Semantic fit", value: s.semantic_score },
        { name: "Skill match", value: s.skill_match_score },
        { name: "Experience", value: s.experience_score },
        { name: "Education", value: s.education_score },
      ]
    : [];

  const barColor = (v) => (v >= 65 ? "#16A34A" : v >= 40 ? "#D97706" : "#DC2626");

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-8 py-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-ink/50 hover:text-ink mb-6 transition-colors"
        >
          <ArrowLeft size={15} /> Back to ranked candidates
        </button>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-2xl border border-black/5 shadow-card p-6 mb-6 flex items-start gap-6"
        >
          <ScoreRing score={s?.final_score || 0} size={90} strokeWidth={7} />
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="font-display text-xl font-semibold text-ink">
                {resume.candidate_name || resume.original_filename}
              </h1>
              <StatusBadge status={s?.status} overridden={s?.hr_override} />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-ink/55 mt-2">
              {resume.candidate_email && (
                <span className="flex items-center gap-1.5"><Mail size={14} /> {resume.candidate_email}</span>
              )}
              {resume.candidate_phone && (
                <span className="flex items-center gap-1.5"><Phone size={14} /> {resume.candidate_phone}</span>
              )}
              <span className="flex items-center gap-1.5"><Briefcase size={14} /> {resume.years_experience} yrs experience</span>
              <span className="flex items-center gap-1.5"><GraduationCap size={14} /> {resume.education_level || "Not detected"}</span>
            </div>
            <p className="text-xs text-ink/35 mt-3 font-mono-num">{resume.original_filename}</p>
          </div>
        </motion.div>

        <div className="grid grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-2xl border border-black/5 shadow-card p-6">
            <h2 className="font-display font-semibold text-ink mb-4">Score breakdown</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={breakdown} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EEF0F3" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: "#8891A0" }} />
                <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12, fill: "#0F1729" }} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={22}>
                  {breakdown.map((b) => <Cell key={b.name} fill={barColor(b.value)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-xs text-ink/40 mt-2">
              Weighted via TF-IDF cosine similarity (35%), skill overlap (40%), experience fit (15%), and education fit (10%).
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-black/5 shadow-card p-6">
            <h2 className="font-display font-semibold text-ink mb-4">Skill match</h2>
            <div className="mb-4">
              <p className="text-xs font-medium text-shortlisted mb-2 flex items-center gap-1.5">
                <CheckCircle2 size={13} /> Matched ({s?.matched_skills?.length || 0})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {s?.matched_skills?.length ? (
                  s.matched_skills.map((sk) => (
                    <span key={sk} className="text-xs bg-shortlisted/10 text-shortlisted px-2 py-0.5 rounded-md font-mono-num">
                      {sk}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-ink/35">None matched</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-rejected mb-2 flex items-center gap-1.5">
                <XCircle size={13} /> Missing ({s?.missing_skills?.length || 0})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {s?.missing_skills?.length ? (
                  s.missing_skills.map((sk) => (
                    <span key={sk} className="text-xs bg-rejected/10 text-rejected px-2 py-0.5 rounded-md font-mono-num">
                      {sk}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-ink/35">No gaps found</span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-black/5 shadow-card p-6">
          <h2 className="font-display font-semibold text-ink mb-1">HR decision</h2>
          <p className="text-sm text-ink/45 mb-4">
            Override the automated screening result if needed — every override is flagged in the ranking table.
          </p>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add a note for this decision (optional)..."
            rows={3}
            className="w-full px-3.5 py-2.5 rounded-lg border border-black/10 focus:border-signal text-sm outline-none transition-colors resize-y mb-4"
          />
          <div className="flex gap-3">
            {STATUS_ACTIONS.map((action) => (
              <button
                key={action.value}
                onClick={() => handleStatusChange(action.value)}
                disabled={updating}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border transition-colors disabled:opacity-50 ${
                  s?.status === action.value
                    ? `bg-${action.color} text-white border-transparent`
                    : "border-black/10 text-ink/70 hover:bg-black/[0.03]"
                }`}
                style={
                  s?.status === action.value
                    ? { backgroundColor: action.color === "shortlisted" ? "#16A34A" : action.color === "review" ? "#D97706" : "#DC2626" }
                    : {}
                }
              >
                {updating ? <Spinner size={15} /> : action.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
