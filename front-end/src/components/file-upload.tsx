"use client";

import React, { useState, useCallback, useEffect } from "react";
import { Upload, Check, AlertCircle, FileIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QuestionsPreview } from "@/components/questions-preview";

// Define document types
const DOCUMENT_TYPES = [
  { value: "VALUE_CHAIN", label: "Value Chain" },
  { value: "STAKEHOLDER_ANALYSIS", label: "Stakeholder Analysis" },
  { value: "AUDIT_REPORT", label: "Audit Report" },
  { value: "RISK_ANALYSIS", label: "Risk Analysis" },
];

// Define supported file types
const SUPPORTED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "text/csv",
  "application/csv",
];

interface ComplianceStandard {
  value: string;
  label: string;
}

interface Question {
  id: string;
  category: string;
  question: string;
  required_documentation: string;
}

export default function FileUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [complianceStandard, setComplianceStandard] = useState<string[]>([]); // Allow multiple standards
  const [documentType, setDocumentType] = useState<string>("");
  const [complianceStandards, setComplianceStandards] = useState<ComplianceStandard[]>([]);
  const [loadingStandards, setLoadingStandards] = useState(true);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const fetchStandards = async () => {
      try {
        setLoadingStandards(true);
        const response = await fetch("http://localhost:4000/documents/standards");

        if (!response.ok) {
          throw new Error(`Failed to fetch standards: ${response.status}`);
        }

        const data = await response.json();
        const standards = data.standards || [];

        const formattedStandards = standards.map((standard: { name: string }) => ({
          value: standard.name,
          label: standard.name.replace(/([A-Z])/g, " $1").trim(),
        }));

        setComplianceStandards(formattedStandards);
      } catch (err) {
        console.error("Error fetching compliance standards:", err);
        setComplianceStandards([
          { value: "ISO27001", label: "ISO 27001" },
          { value: "NEN7510", label: "NEN 7510" },
        ]);
      } finally {
        setLoadingStandards(false);
      }
    };

    fetchStandards();
  }, []);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
    }
  }, [isDragging]);

  const isFileTypeSupported = (file: File): boolean => {
    const fileType = file.type;
    const fileName = file.name.toLowerCase();

    if (fileType && SUPPORTED_FILE_TYPES.includes(fileType)) {
      return true;
    }

    const fileExt = fileName.substring(fileName.lastIndexOf("."));
    return [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".csv"].includes(fileExt);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles.length) {
      const selectedFile = droppedFiles[0];

      if (!isFileTypeSupported(selectedFile)) {
        setErrorMessage("Unsupported file format. Please upload a PDF, Word document, or Excel file.");
        setUploadStatus("error");
        return;
      }

      handleFile(selectedFile);
    }
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (!isFileTypeSupported(selectedFile)) {
        setErrorMessage("Unsupported file format. Please upload a PDF, Word document, or Excel file.");
        setUploadStatus("error");
        return;
      }

      handleFile(selectedFile);
    }
  }, [isFileTypeSupported]);

  const handleFile = (selectedFile: File) => {
    setFile(selectedFile);
    setUploadStatus("idle");
    setUploadProgress(0);
    setErrorMessage("");

    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const uploadFile = useCallback(() => {
    if (!file) return;

    if (complianceStandard.length === 0) {
      setErrorMessage("Please select at least one compliance standard");
      setUploadStatus("error");
      return;
    }

    if (!documentType) {
      setErrorMessage("Please select a document type");
      setUploadStatus("error");
      return;
    }

    setUploadStatus("uploading");
    setUploadProgress(0);

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 85) {
          clearInterval(interval);
          return 95;
        }
        return prev + Math.floor(Math.random() * 10);
      });
    }, 200);

    const formData = new FormData();
    formData.append("file", file);
    complianceStandard.forEach((standard) => {
      formData.append("complianceStandards", standard); // Handling multiple standards
    });
    formData.append("documentType", documentType);

    fetch("http://localhost:4000/documents/upload", {
      method: "POST",
      body: formData,
    })
        .then((response) => {
          clearInterval(interval);
          if (!response.ok) {
            throw new Error(`Server responded with status: ${response.status}`);
          }
          return response.json();
        })
        .then((data) => {
          setUploadStatus("success");
          setUploadProgress(100);
          if (data.success && data.data) {
            setQuestions(data.data);
            setShowPreview(true);
          }
        })
        .catch((error) => {
          clearInterval(interval);
          setUploadStatus("error");
          setErrorMessage(error.message || "There was an error uploading your file. Please try again.");
        });
  }, [file, complianceStandard, documentType]);

  const handleExportQuestions = useCallback((questionsToExport: Question[], format: string = "excel") => {
    fetch("http://localhost:4000/documents/export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: questionsToExport, format: format }),
    })
        .then((response) => response.blob())
        .then((blob) => {
          const link = document.createElement("a");
          const url = window.URL.createObjectURL(blob);
          link.href = url;

          let filename = "audit_questions";
          switch (format) {
            case "excel":
              filename += ".xlsx";
              break;
            case "word":
              filename += ".docx";
              break;
            case "pdf":
              filename += ".pdf";
              break;
            default:
              filename += ".xlsx";
          }

          link.download = filename;
          link.click();
          window.URL.revokeObjectURL(url);

          setShowPreview(false);
          setQuestions(null);
        })
        .catch((error) => {
          console.error("Export error:", error);
          alert(`Error exporting questions: ${error.message}`);
        });
  }, []);

  const closePreview = useCallback(() => {
    setShowPreview(false);
    setQuestions(null);
  }, []);

  const resetUpload = useCallback(() => {
    setFile(null);
    setUploadStatus("idle");
    setUploadProgress(0);
    setErrorMessage("");

    const fileInput = document.getElementById('file-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }, []);

  const renderContent = () => {
    if (showPreview && questions) {
      return <QuestionsPreview questions={questions} onExport={handleExportQuestions} onClose={closePreview} />;
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
          <div className="w-full max-w-3xl space-y-8">
            <div className="text-center">
              <h1 className="text-4xl font-bold tracking-tight">File Upload</h1>
              <p className="mt-3 text-xl text-muted-foreground">Upload your file by dragging and dropping or selecting it below</p>
            </div>

            <div className={cn("relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-12 transition-colors", isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25", uploadStatus === "success" ? "border-green-500 bg-green-50 dark:bg-green-950/20" : "", uploadStatus === "error" ? "border-red-500 bg-red-50 dark:bg-red-950/20" : "")} onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} onDragOver={handleDragOver} onDrop={handleDrop}>
              {/* Dropdown selectors */}
              <div className="w-full max-w-md space-y-4 mb-6">
                <div className="space-y-2">
                  <label htmlFor="compliance-standard" className="text-sm font-medium">Compliance Standards</label>
                  <div className="border rounded-md p-2 max-h-[200px] overflow-y-auto">
                    {loadingStandards ? (
                        <div className="text-sm text-muted-foreground p-2">Loading standards...</div>
                    ) : (
                        complianceStandards.map((standard) => (
                            <div key={standard.value} className="flex items-center p-2 hover:bg-accent rounded-sm">
                              <input type="checkbox" id={`standard-${standard.value}`} value={standard.value} checked={complianceStandard.includes(standard.value)} onChange={(e) => {
                                const selected = e.target.value;
                                setComplianceStandard((prev) =>
                                    prev.includes(selected) ? prev.filter((s) => s !== selected) : [...prev, selected]
                                );
                              }} className="mr-2" />
                              <label htmlFor={`standard-${standard.value}`} className="text-sm cursor-pointer">
                                {standard.label}
                              </label>
                            </div>
                        ))
                    )}
                  </div>
                  {complianceStandard.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {complianceStandard.map((standard) => (
                            <div key={standard} className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm">
                              <span>{standard}</span>
                              <button onClick={() => {
                                setComplianceStandard(prev => prev.filter(s => s !== standard));
                              }} className="ml-1 text-primary hover:text-primary/80">×</button>
                            </div>
                        ))}
                      </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="document-type" className="text-sm font-medium">Document Type</label>
                  <Select value={documentType} onValueChange={setDocumentType}>
                    <SelectTrigger id="document-type" className="w-full">
                      <SelectValue placeholder="Select document type" />
                    </SelectTrigger>
                    <SelectContent>
                      {DOCUMENT_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {uploadStatus === "idle" && !file && (
                  <>
                    <div className="mb-4 rounded-full bg-primary/10 p-4">
                      <Upload className="h-10 w-10 text-primary" />
                    </div>
                    <h3 className="mb-2 text-xl font-medium">Drag & Drop your file here</h3>
                    <p className="mb-6 text-center text-muted-foreground">or click the button below to browse your files</p>
                    <input id="file-upload" type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv" onChange={handleFileInput} />
                    <Button onClick={() => document.getElementById('file-upload')?.click()} size="lg">Select File</Button>
                  </>
              )}

              {file && uploadStatus === "idle" && (
                  <div className="flex w-full flex-col items-center space-y-4">
                    <div className="flex items-center justify-center rounded-full bg-primary/10 p-4">
                      <FileIcon className="h-10 w-10 text-primary" />
                    </div>
                    <div className="text-center">
                      <h3 className="text-xl font-medium">{file.name}</h3>
                      <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <div className="flex gap-3">
                      <Button onClick={uploadFile} size="lg">Upload File</Button>
                      <Button onClick={resetUpload} variant="outline" size="lg">Cancel</Button>
                    </div>
                  </div>
              )}

              {uploadStatus === "uploading" && (
                  <div className="flex w-full flex-col items-center space-y-4">
                    <div className="flex items-center justify-center rounded-full bg-primary/10 p-4">
                      <FileIcon className="h-10 w-10 text-primary" />
                    </div>
                    <div className="text-center">
                      <h3 className="text-xl font-medium">{file?.name}</h3>
                      <p className="text-sm text-muted-foreground">{file?.size ? (file.size / 1024 / 1024).toFixed(2) : 0} MB</p>
                    </div>
                    <div className="w-full max-w-md space-y-2">
                      <Progress value={uploadProgress} className="h-2 w-full" />
                      <p className="text-center text-sm text-muted-foreground">Uploading... {uploadProgress}%</p>
                    </div>
                    <Button onClick={resetUpload} variant="outline">Cancel</Button>
                  </div>
              )}

              {uploadStatus === "success" && (
                  <div className="flex w-full flex-col items-center space-y-4">
                    <div className="flex items-center justify-center rounded-full bg-green-100 p-4 dark:bg-green-900/30">
                      <Check className="h-10 w-10 text-green-600 dark:text-green-400" />
                    </div>
                    <div className="text-center">
                      <h3 className="text-xl font-medium">Upload Complete!</h3>
                      <p className="text-muted-foreground">{file?.name} has been successfully uploaded</p>
                    </div>
                    <Button onClick={resetUpload} size="lg">Upload Another File</Button>
                  </div>
              )}

              {uploadStatus === "error" && (
                  <div className="flex w-full flex-col items-center space-y-4">
                    <div className="flex items-center justify-center rounded-full bg-red-100 p-4 dark:bg-red-900/30">
                      <AlertCircle className="h-10 w-10 text-red-600 dark:text-red-400" />
                    </div>
                    <div className="text-center">
                      <h3 className="text-xl font-medium">Upload Failed</h3>
                      <p className="text-muted-foreground">{errorMessage || "There was an error uploading your file. Please try again."}</p>
                    </div>
                    <div className="flex gap-3">
                      <Button onClick={() => uploadFile()} size="lg">Try Again</Button>
                      <Button onClick={resetUpload} variant="outline" size="lg">Cancel</Button>
                    </div>
                  </div>
              )}
            </div>

            <div className="text-center text-sm text-muted-foreground">
              <p>Supported file formats: PDF, Word (.doc, .docx), Excel (.xls, .xlsx, .csv)</p>
              <p>Maximum file size: 52MB</p>
            </div>
          </div>
        </div>
    );
  };

  return renderContent();
}
