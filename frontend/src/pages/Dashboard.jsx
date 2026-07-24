import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Briefcase, Users, CheckCircle2, Clock, Plus, ArrowRight } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import AppShell from "../components/AppShell";
import { fetchDashboardStats, listJobs } from "../api/resources";
import { SkeletonCard } from "../components/Loading";
import { useAuth } from "../context/AuthContext";

const COLORS = { Shortlisted: "#16A34A", "Under Review": "#D97706", Rejected: "#DC2626" };

function StatCard({ icon: Icon, label, value, accent, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="bg-white rounded-2xl border border-black/5 shadow-card p-5"
    >
      <div className="flex items-center justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center`} style={{ background: `${accent}15` }}>
          <Icon size={18} style={{ color: accent }} />
        </div>
      </div>
      <p className="font-mono-num text-3xl font-semibold text-ink">{value}</p>
      <p className="text-sm text-ink/50 mt-0.5">{label}</p>
    </motion.div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchDashboardStats(), listJobs()])
      .then(([statsRes, jobsRes]) => {
        setStats(statsRes.data);
        setJobs(jobsRes.data.slice(0, 5));
      })
      .finally(() => setLoading(false));
  }, []);

  const pieData = stats
    ? [
        { name: "Shortlisted", value: stats.shortlisted },
        { name: "Under Review", value: stats.under_review },
        { name: "Rejected", value: stats.rejected },
      ].filter((d) => d.value > 0)
    : [];

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-semibold text-ink">
              Welcome back, {user?.full_name?.split(" ")[0]}
            </h1>
            <p className="text-sm text-ink/50 mt-1">Here's how your hiring pipeline is looking today.</p>
          </div>
          <Link
            to="/jobs/new"
            className="flex items-center gap-2 bg-ink text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-ink-light transition-colors"
          >
            <Plus size={16} /> New job posting
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-4 gap-4 mb-8">
            {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-4 mb-8">
            <StatCard icon={Briefcase} label="Active job postings" value={stats.active_jobs} accent="#0EA5A4" delay={0} />
            <StatCard icon={Users} label="Resumes screened" value={stats.total_resumes} accent="#243147" delay={0.05} />
            <StatCard icon={CheckCircle2} label="Shortlisted candidates" value={stats.shortlisted} accent="#16A34A" delay={0.1} />
            <StatCard icon={Clock} label="Avg. match score" value={`${stats.avg_score}%`} accent="#D97706" delay={0.15} />
          </div>
        )}

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2 bg-white rounded-2xl border border-black/5 shadow-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold text-ink">Recent job postings</h2>
              <Link to="/jobs" className="text-sm text-signal-dark font-medium flex items-center gap-1 hover:underline">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            {loading ? (
              <div className="space-y-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
            ) : jobs.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-ink/50 text-sm mb-3">No job postings yet. Create one to start screening resumes.</p>
                <Link to="/jobs/new" className="text-signal-dark font-medium text-sm hover:underline">
                  Create your first job posting →
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-black/5">
                {jobs.map((job) => (
                  <Link
                    key={job.id}
                    to={`/jobs/${job.id}`}
                    className="flex items-center justify-between py-3.5 group"
                  >
                    <div>
                      <p className="font-medium text-ink group-hover:text-signal-dark transition-colors">{job.title}</p>
                      <p className="text-xs text-ink/45 mt-0.5">{job.department || "General"} · {job.location || "Remote"}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono-num text-ink/50">{job.resume_count} resumes</span>
                      <ArrowRight size={16} className="text-ink/30 group-hover:text-signal-dark group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-black/5 shadow-card p-6">
            <h2 className="font-display font-semibold text-ink mb-4">Screening breakdown</h2>
            {loading ? (
              <SkeletonCard />
            ) : pieData.length === 0 ? (
              <p className="text-sm text-ink/45 text-center py-10">No resumes screened yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
