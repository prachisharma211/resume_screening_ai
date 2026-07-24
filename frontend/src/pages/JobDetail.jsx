import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Search, Download, ChevronDown, MapPin, Clock, Trash2, UploadCloud,
} from "lucide-react";
import AppShell from "../components/AppShell";
import ScoreRing from "../components/ScoreRing";
import StatusBadge from "../components/StatusBadge";
import ResumeUploadZone from "../components/ResumeUploadZone";
import { SkeletonRow } from "../components/Loading";
import { getJob, listRankedResumes, uploadResumes, exportRankedCSV, deleteResume } from "../api/resources";
import { extractErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";

const STATUS_OPTIONS = ["All statuses", "Shortlisted", "Under Review", "Rejected"];

export default function JobDetail() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [search, setSearch] = useState("");
  const [exporting, setExporting] = useState(false);

  const loadResumes = useCallback(() => {
    const params = {};
    if (statusFilter !== "All statuses") params.status = statusFilter;
    if (search) params.search = search;
    return listRankedResumes(jobId, params).then((res) => setResumes(res.data));
  }, [jobId, statusFilter, search]);

  useEffect(() => {
    setLoading(true);
    Promise.all([getJob(jobId), loadResumes()])
      .then(([jobRes]) => setJob(jobRes.data))
      .catch(() => toast.error("Couldn't load this job posting."))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  useEffect(() => {
    if (!loading) loadResumes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search]);

  const handleUpload = async (files) => {
    setUploading(true);
    try {
      const res = await uploadResumes(jobId, files);
      toast.success(`Screened ${res.data.length} resume${res.data.length > 1 ? "s" : ""} with the NLP pipeline.`);
      await loadResumes();
      const jobRes = await getJob(jobId);
      setJob(jobRes.data);
      setShowUpload(false);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await exportRankedCSV(jobId, statusFilter !== "All statuses" ? statusFilter : null);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `ranked_candidates_${job?.title?.replace(/\s+/g, "_") || jobId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Ranked candidate list exported.");
    } catch {
      toast.error("Couldn't export the candidate list.");
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (e, resume) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`Remove ${resume.candidate_name || resume.original_filename} from this job?`)) return;
    try {
      await deleteResume(resume.id);
      setResumes((prev) => prev.filter((r) => r.id !== resume.id));
      toast.success("Resume removed.");
    } catch {
      toast.error("Couldn't remove this resume.");
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-8 py-8">
        <button
          onClick={() => navigate("/jobs")}
          className="flex items-center gap-1.5 text-sm text-ink/50 hover:text-ink mb-6 transition-colors"
        >
          <ArrowLeft size={15} /> All job postings
        </button>

        {loading || !job ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <SkeletonRow key={i} />)}</div>
        ) : (
          <>
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="font-display text-2xl font-semibold text-ink">{job.title}</h1>
                <div className="flex items-center gap-4 text-sm text-ink/50 mt-1.5">
                  <span className="flex items-center gap-1"><MapPin size={14} /> {job.location || "Remote"}</span>
                  <span className="flex items-center gap-1"><Clock size={14} /> {job.min_experience}+ yrs experience</span>
                  <span>{job.department}</span>
                </div>
              </div>
              <button
                onClick={() => setShowUpload((v) => !v)}
                className="flex items-center gap-2 bg-ink text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-ink-light transition-colors"
              >
                <UploadCloud size={16} /> Upload resumes
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-black/5 shadow-card p-5 mb-6">
              <p className="text-sm text-ink/70 leading-relaxed line-clamp-3">{job.description}</p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {job.required_skills.map((s) => (
                  <span key={s} className="text-xs bg-signal-light text-signal-dark px-2 py-0.5 rounded-md font-mono-num">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <AnimatePresence>
              {showUpload && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden mb-6"
                >
                  <ResumeUploadZone onUpload={handleUpload} uploading={uploading} />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center justify-between mb-4 gap-3">
              <h2 className="font-display font-semibold text-ink">
                Ranked candidates <span className="text-ink/40 font-normal font-mono-num">({resumes.length})</span>
              </h2>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink/35" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search candidates..."
                    className="pl-8 pr-3 py-2 rounded-lg border border-black/10 focus:border-signal text-sm outline-none w-48 transition-colors"
                  />
                </div>
                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="appearance-none pl-3 pr-8 py-2 rounded-lg border border-black/10 focus:border-signal text-sm outline-none bg-white transition-colors"
                  >
                    {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink/35 pointer-events-none" />
                </div>
                <button
                  onClick={handleExport}
                  disabled={exporting || resumes.length === 0}
                  className="flex items-center gap-1.5 border border-black/10 text-sm font-medium px-3.5 py-2 rounded-lg hover:bg-black/[0.03] transition-colors disabled:opacity-40"
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-black/5 shadow-card overflow-hidden">
              {resumes.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-ink/50 text-sm mb-1">No candidates match these filters yet.</p>
                  <p className="text-xs text-ink/35">Upload resumes to see them ranked here automatically.</p>
                </div>
              ) : (
                <div>
                  {resumes.map((r, i) => (
                    <motion.div
                      key={r.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.25, delay: Math.min(i * 0.03, 0.3) }}
                    >
                      <Link
                        to={`/candidates/${r.id}`}
                        className="flex items-center gap-4 px-5 py-4 border-b border-black/5 last:border-0 hover:bg-black/[0.015] transition-colors group"
                      >
                        <span className="w-6 text-center text-xs font-mono-num text-ink/30">{i + 1}</span>
                        <ScoreRing score={r.screening?.final_score || 0} size={52} strokeWidth={5} />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-ink truncate group-hover:text-signal-dark transition-colors">
                            {r.candidate_name || r.original_filename}
                          </p>
                          <p className="text-xs text-ink/45 truncate mt-0.5">
                            {r.candidate_email || "No email detected"} · {r.years_experience}y exp · {r.education_level || "Education N/A"}
                          </p>
                        </div>
                        <div className="hidden md:flex flex-wrap gap-1 max-w-[220px] justify-end">
                          {(r.extracted_skills || []).slice(0, 3).map((s) => (
                            <span key={s} className="text-[11px] bg-ink/5 text-ink/60 px-1.5 py-0.5 rounded font-mono-num">
                              {s}
                            </span>
                          ))}
                        </div>
                        <StatusBadge status={r.screening?.status} overridden={r.screening?.hr_override} />
                        <button
                          onClick={(e) => handleDelete(e, r)}
                          className="text-ink/25 hover:text-rejected transition-colors shrink-0"
                          aria-label="Remove resume"
                        >
                          <Trash2 size={15} />
                        </button>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
