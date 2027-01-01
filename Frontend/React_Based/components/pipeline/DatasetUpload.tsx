"use client";

import { useState, useRef } from "react";
import { UploadCloud, FileType, CheckCircle } from "lucide-react";
import { useSession } from "@/lib/session-context";

export function DatasetUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const { isExecuting, createAndUpload } = useSession();
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelection([...e.dataTransfer.files]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileSelection([...e.target.files]);
    }
    e.target.value = "";
  };

  const handleFileSelection = (selected: File[]) => {
    // Only warn if they upload a file that might genuinely be unsupported,
    // though the backend accepts a wide range of LOM files (.json, .log, .yaml, .txt, .csv, ...)
    const validExts = [
      "csv",
      "json",
      "log",
      "txt",
      "py",
      "js",
      "ts",
      "yaml",
      "yml",
    ];

    const wrong = selected.filter(
      (f) => !validExts.includes(f.name.split(".").pop()?.toLowerCase() ?? ""),
    );
    if (wrong.length) {
      setError(`EVA can't read ${wrong.map((f) => f.name).join(", ")}.`);
      return;
    }
    setError("");
    setFiles(selected);
  };

  const handleUpload = async () => {
    if (!files.length) return;
    await createAndUpload(files);
  };

  return (
    <div className="w-full max-w-4xl mx-auto mt-10">
      <div
        className={`border-2 border-dashed rounded-2xl p-12 transition-all duration-300 flex flex-col items-center justify-center text-center ${
          isDragging
            ? "border-white/20 bg-white/[0.04]"
            : files.length
              ? "border-green-500/40 bg-green-900/5"
              : "border-white/[0.06] hover:border-white/20 hover:bg-white/[0.02]"
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type="file"
          multiple
          aria-label="Choose files"
          accept=".csv,.json,.log,.txt,.yaml,.yml,.py,.js,.ts"
          className="hidden"
          ref={fileInputRef}
          onChange={handleFileInput}
        />

        {!files.length ? (
          <>
            <div className="w-20 h-20 rounded-full bg-[#0A0A0A] flex items-center justify-center mb-6 border border-white/[0.06]">
              <UploadCloud className="w-10 h-10 text-white/40" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">
              Upload your dataset
            </h3>
            <p className="text-white/70 max-w-lg mx-auto mb-2">
              One CSV file: EVA explains your data.
            </p>
            <p className="text-white/70 max-w-lg mx-auto mb-8">
              Logs, metrics, code and settings together: EVA finds out why a
              system failed.
            </p>
            <button
              suppressHydrationWarning
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-3 rounded-lg bg-[#0A0A0A] border border-white/[0.06] text-white hover:bg-white/[0.06] transition-all focus:outline-none"
            >
              Choose files
            </button>
          </>
        ) : (
          <>
            <div className="w-20 h-20 rounded-full bg-green-900/20 flex items-center justify-center mb-6 border border-green-500/30">
              <FileType className="w-10 h-10 text-green-400" />
            </div>
            <ul className="mb-8 space-y-1">
              {files.map((f) => (
                <li
                  key={f.name}
                  className="text-xl font-bold text-white flex gap-4 justify-between"
                >
                  {f.name}
                  <span className="font-normal text-white/60">
                    {(f.size / 1024).toFixed(1)} KB
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex gap-4">
              <button
                suppressHydrationWarning
                onClick={() => setFiles([])}
                className="px-6 py-3 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-900/20 transition-all focus:outline-none"
                disabled={isExecuting}
              >
                Remove
              </button>
              <button
                suppressHydrationWarning
                onClick={handleUpload}
                disabled={isExecuting}
                className="px-8 py-3 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white font-bold transition-all focus:outline-none disabled:opacity-70 flex items-center gap-2"
              >
                {isExecuting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    Confirm & Start EVA
                  </>
                )}
              </button>
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="mt-4 text-red-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
