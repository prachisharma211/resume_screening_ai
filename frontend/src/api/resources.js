import client from "./client";

// ---- Auth ----
export const registerHR = (payload) => client.post("/api/auth/register", payload);
export const loginHR = (payload) => client.post("/api/auth/login", payload);
export const fetchMe = () => client.get("/api/auth/me");

// ---- Jobs ----
export const listJobs = () => client.get("/api/jobs");
export const getJob = (jobId) => client.get(`/api/jobs/${jobId}`);
export const createJob = (payload) => client.post("/api/jobs", payload);
export const updateJob = (jobId, payload) => client.put(`/api/jobs/${jobId}`, payload);
export const deleteJob = (jobId) => client.delete(`/api/jobs/${jobId}`);

// ---- Resumes / Screening ----
export const uploadResumes = (jobId, files, onUploadProgress) => {
  const formData = new FormData();
  files.forEach((f) => formData.append("files", f));
  return client.post(`/api/jobs/${jobId}/resumes`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress,
  });
};

export const listRankedResumes = (jobId, params = {}) =>
  client.get(`/api/jobs/${jobId}/resumes`, { params });

export const getResume = (resumeId) => client.get(`/api/resumes/${resumeId}`);
export const deleteResume = (resumeId) => client.delete(`/api/resumes/${resumeId}`);
export const updateResumeStatus = (resumeId, payload) =>
  client.patch(`/api/resumes/${resumeId}/status`, payload);

export const exportRankedCSV = (jobId, statusFilter) =>
  client.get(`/api/jobs/${jobId}/resumes/export`, {
    params: statusFilter ? { status: statusFilter } : {},
    responseType: "blob",
  });

// ---- Dashboard ----
export const fetchDashboardStats = () => client.get("/api/dashboard/stats");
