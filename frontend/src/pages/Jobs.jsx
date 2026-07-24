import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, MapPin, Users, Trash2, Briefcase } from "lucide-react";
import AppShell from "../components/AppShell";
import { listJobs, deleteJob } from "../api/resources";
import { SkeletonCard } from "../components/Loading";
import { useToast } from "../context/ToastContext";

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const toast = useToast();

  const load = () => {
    setLoading(true);
    listJobs()
      .then((res) => setJobs(res.data))
      .catch(() => toast.error("Couldn't load job postings."))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (job) => {
    if (!window.confirm(`Delete "${job.title}" and all its screened resumes? This can't be undone.`)) return;
    setDeletingId(job.id);
    try {
      await deleteJob(job.id);
      setJobs((prev) => prev.filter((j) => j.id !== job.id));
      toast.success(`"${job.title}" was deleted.`);
    } catch {
      toast.error("Couldn't delete this job posting.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink">Job postings</h1>
            <p className="text-sm text-ink/50 mt-1">Create a posting, then upload resumes to rank candidates automatically.</p>
          </div>
          <Link
            to="/jobs/new"
            className="flex items-center gap-2 bg-ink text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-ink-light transition-colors"
          >
            <Plus size={16} /> New job posting
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4">
            {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-black/10 py-20 text-center">
            <Briefcase className="w-10 h-10 text-ink/20 mx-auto mb-3" />
            <p className="text-ink/60 mb-1">No job postings yet</p>
            <p className="text-sm text-ink/40 mb-5">Add a job description and start ranking candidates in minutes.</p>
            <Link to="/jobs/new" className="inline-flex items-center gap-2 bg-ink text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-ink-light transition-colors">
              <Plus size={16} /> Create job posting
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {jobs.map((job, i) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.04 }}
                className="bg-white rounded-2xl border border-black/5 shadow-card p-5 hover:shadow-popover transition-shadow group"
              >
                <div className="flex items-start justify-between mb-3">
                  <Link to={`/jobs/${job.id}`} className="flex-1">
                    <h3 className="font-display font-semibold text-ink group-hover:text-signal-dark transition-colors">
                      {job.title}
                    </h3>
                  </Link>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${job.is_active ? "bg-shortlisted/10 text-shortlisted" : "bg-ink/10 text-ink/50"}`}>
                    {job.is_active ? "Open" : "Closed"}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs text-ink/50 mb-4">
                  <span className="flex items-center gap-1"><MapPin size={13} /> {job.location || "Remote"}</span>
                  <span className="flex items-center gap-1"><Users size={13} /> {job.resume_count} resumes</span>
                </div>
                <p className="text-sm text-ink/60 line-clamp-2 mb-4">{job.description}</p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {job.required_skills.slice(0, 5).map((s) => (
                    <span key={s} className="text-xs bg-signal-light text-signal-dark px-2 py-0.5 rounded-md font-mono-num">
                      {s}
                    </span>
                  ))}
                  {job.required_skills.length > 5 && (
                    <span className="text-xs text-ink/40 px-1 py-0.5">+{job.required_skills.length - 5} more</span>
                  )}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-black/5">
                  <Link to={`/jobs/${job.id}`} className="text-sm font-medium text-signal-dark hover:underline">
                    View ranked candidates →
                  </Link>
                  <button
                    onClick={() => handleDelete(job)}
                    disabled={deletingId === job.id}
                    className="text-ink/30 hover:text-rejected transition-colors disabled:opacity-40"
                    aria-label={`Delete ${job.title}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
