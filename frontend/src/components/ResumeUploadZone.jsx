import { useCallback, useRef, useState } from "react";
import { UploadCloud, FileText, X } from "lucide-react";
import { Spinner } from "./Loading";

const ACCEPTED = [".pdf", ".docx", ".txt"];

export default function ResumeUploadZone({ onUpload, uploading }) {
  const [dragActive, setDragActive] = useState(false);
  const [pending, setPending] = useState([]);
  const inputRef = useRef(null);

  const addFiles = (fileList) => {
    const files = Array.from(fileList).filter((f) =>
      ACCEPTED.some((ext) => f.name.toLowerCase().endsWith(ext))
    );
    setPending((prev) => [...prev, ...files]);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);
    addFiles(e.dataTransfer.files);
  }, []);

  const removePending = (idx) => setPending((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async () => {
    if (pending.length === 0) return;
    await onUpload(pending);
    setPending([]);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl px-6 py-10 text-center cursor-pointer transition-colors ${
          dragActive ? "border-signal bg-signal-light/40" : "border-black/10 hover:border-signal/50 bg-white"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED.join(",")}
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
        />
        <UploadCloud className="w-9 h-9 mx-auto text-signal mb-2" />
        <p className="text-sm font-medium text-ink">Drop resumes here, or click to browse</p>
        <p className="text-xs text-ink/45 mt-1">Supports PDF, DOCX, and TXT · Up to 5MB per file</p>
      </div>

      {pending.length > 0 && (
        <div className="mt-4 space-y-2 animate-fade-in">
          {pending.map((f, i) => (
            <div key={`${f.name}-${i}`} className="flex items-center gap-3 bg-white border border-black/5 rounded-lg px-3.5 py-2.5">
              <FileText size={16} className="text-signal shrink-0" />
              <span className="text-sm text-ink flex-1 truncate">{f.name}</span>
              <span className="text-xs text-ink/40 font-mono-num">{(f.size / 1024).toFixed(0)} KB</span>
              <button onClick={() => removePending(i)} className="text-ink/30 hover:text-rejected transition-colors">
                <X size={15} />
              </button>
            </div>
          ))}
          <button
            onClick={handleSubmit}
            disabled={uploading}
            className="w-full flex items-center justify-center gap-2 bg-signal text-ink font-medium py-2.5 rounded-lg hover:bg-signal-dark hover:text-white transition-colors disabled:opacity-60 mt-2"
          >
            {uploading ? (
              <>
                <Spinner size={16} /> Analyzing with NLP pipeline...
              </>
            ) : (
              `Screen ${pending.length} resume${pending.length > 1 ? "s" : ""}`
            )}
          </button>
        </div>
      )}
    </div>
  );
}
