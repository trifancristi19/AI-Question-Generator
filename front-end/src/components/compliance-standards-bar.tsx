"use client";

import { useEffect, useState, useRef } from "react";
import {
  FileIcon,
  AlertCircle,
  Download,
  Upload,
  Check,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ComplianceStandard {
  name: string;
  fileName: string;
  size: number;
  lastModified: string;
}

export function ComplianceStandardsBar() {
  const [standards, setStandards] = useState<ComplianceStandard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStandard, setSelectedStandard] =
    useState<ComplianceStandard | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<
    "idle" | "uploading" | "success" | "error"
  >("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleteStatus, setDeleteStatus] = useState<
    "idle" | "deleting" | "success" | "error"
  >("idle");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchStandards = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          "http://localhost:4000/documents/standards"
        );

        if (!response.ok) {
          throw new Error(`Failed to fetch standards: ${response.status}`);
        }

        const data = await response.json();
        setStandards(data.standards || []);
        setError(null);
      } catch (err) {
        console.error("Error fetching compliance standards:", err);
        setError(
          "Failed to load compliance standards. Please try again later."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchStandards();
  }, [uploadStatus]);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleViewDetails = (standard: ComplianceStandard) => {
    setSelectedStandard(standard);
    setDialogOpen(true);
  };

  const handleDownload = (fileName: string) => {
    // Create a link to download the file
    const downloadUrl = `http://localhost:4000/documents/standards/${fileName}`;
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDelete = async (fileName: string, event: React.MouseEvent) => {
    event.stopPropagation(); // Prevent card click

    if (!confirm(`Are you sure you want to delete "${fileName}"?`)) {
      return;
    }

    setDeleteStatus("deleting");
    setDeleteError(null);

    try {
      const response = await fetch(
        `http://localhost:4000/documents/standards/${fileName}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete standard");
      }

      // Update the standards list by removing the deleted standard
      setStandards((prevStandards) =>
        prevStandards.filter((std) => std.fileName !== fileName)
      );

      setDeleteStatus("success");
    } catch (err) {
      console.error("Error deleting standard:", err);
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete standard"
      );
      setDeleteStatus("error");
    } finally {
      setTimeout(() => {
        setDeleteStatus("idle");
      }, 1500);
    }
  };

  const openFileSelector = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    if (!file.name.endsWith(".pdf")) {
      setUploadError("Only PDF files are supported for standards.");
      setUploadStatus("error");
      return;
    }

    setUploadDialogOpen(true);
    setUploadStatus("uploading");
    setUploadProgress(0);
    setUploadError(null);

    // Simulate progress
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 95) {
          clearInterval(interval);
          return 95;
        }
        return prev + Math.floor(Math.random() * 10);
      });
    }, 200);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        "http://localhost:4000/documents/standards/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      clearInterval(interval);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to upload standard");
      }

      setUploadProgress(100);
      setUploadStatus("success");

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Close dialog after success
      setTimeout(() => {
        setUploadDialogOpen(false);
        setUploadStatus("idle");
      }, 1500);
    } catch (err) {
      clearInterval(interval);
      console.error("Error uploading standard:", err);
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload standard"
      );
      setUploadStatus("error");
    }
  };

  if (loading) {
    return (
      <div className="w-full p-4 bg-muted/40 rounded-lg">
        <h2 className="text-lg font-semibold mb-4">Compliance Standards</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2].map((i) => (
            <Card key={i} className="overflow-hidden">
              <CardHeader className="p-4">
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-8 w-1/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full p-4 bg-destructive/10 rounded-lg flex items-center gap-3">
        <AlertCircle className="h-5 w-5 text-destructive" />
        <p className="text-sm text-destructive">{error}</p>
      </div>
    );
  }

  if (standards.length === 0) {
    return (
      <div className="w-full p-6 bg-muted/40 rounded-lg text-center">
        <h2 className="text-lg font-semibold mb-2">Compliance Standards</h2>
        <p className="text-muted-foreground">
          No compliance standards available.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="w-full p-4 bg-muted/40 rounded-lg">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Compliance Standards</h2>
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
            onClick={openFileSelector}
          >
            <Upload className="h-4 w-4" />
            Upload Standard
          </Button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".pdf"
            className="hidden"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {standards.map((standard) => (
            <Card key={standard.fileName} className="overflow-hidden">
              <CardHeader className="p-4">
                <div className="flex items-center gap-2">
                  <FileIcon className="h-5 w-5 text-primary" />
                  <CardTitle className="text-base">{standard.name}</CardTitle>
                </div>
                <CardDescription>
                  {formatFileSize(standard.size)}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <p className="text-sm text-muted-foreground mb-4">
                  Last updated:{" "}
                  {new Date(standard.lastModified).toLocaleDateString()}
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex items-center gap-2"
                    onClick={() => handleViewDetails(standard)}
                  >
                    View Details
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex items-center gap-2"
                    onClick={() => handleDownload(standard.fileName)}
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex items-center gap-2 text-destructive hover:bg-destructive/10"
                    onClick={(e) => handleDelete(standard.fileName, e)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="sm:max-w-md"
          onClose={() => setDialogOpen(false)}
        >
          <DialogHeader>
            <DialogTitle>{selectedStandard?.name}</DialogTitle>
            <DialogDescription>
              Standard details and download options
            </DialogDescription>
          </DialogHeader>
          {selectedStandard && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="font-medium">File Name:</div>
                <div>{selectedStandard.fileName}</div>

                <div className="font-medium">File Size:</div>
                <div>{formatFileSize(selectedStandard.size)}</div>

                <div className="font-medium">Last Updated:</div>
                <div>
                  {new Date(selectedStandard.lastModified).toLocaleDateString()}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Compliance Standard</DialogTitle>
            <DialogDescription>
              {uploadStatus === "uploading" && "Uploading your standard..."}
              {uploadStatus === "success" && "Standard uploaded successfully!"}
              {uploadStatus === "error" && "Failed to upload standard."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {uploadStatus === "uploading" && (
              <div className="space-y-2">
                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300 ease-in-out"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-sm text-center text-muted-foreground">
                  {uploadProgress}% complete
                </p>
              </div>
            )}

            {uploadStatus === "success" && (
              <div className="flex items-center justify-center text-center py-4">
                <div className="flex flex-col items-center gap-2">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Check className="h-6 w-6 text-primary" />
                  </div>
                  <p className="text-sm font-medium">
                    Standard uploaded successfully!
                  </p>
                </div>
              </div>
            )}

            {uploadStatus === "error" && (
              <div className="p-4 rounded-md bg-destructive/10 text-destructive text-sm">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 mt-0.5" />
                  <div>
                    {uploadError ||
                      "An error occurred while uploading the standard."}
                  </div>
                </div>
              </div>
            )}

            {uploadStatus !== "success" && (
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  onClick={() => setUploadDialogOpen(false)}
                  disabled={uploadStatus === "uploading"}
                >
                  {uploadStatus === "error" ? "Close" : "Cancel"}
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete status notification */}
      {deleteStatus === "error" && deleteError && (
        <div className="fixed bottom-4 right-4 p-4 bg-destructive text-destructive-foreground rounded-lg shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-bottom-8">
          <AlertCircle className="h-5 w-5" />
          <p>{deleteError}</p>
        </div>
      )}

      {deleteStatus === "success" && (
        <div className="fixed bottom-4 right-4 p-4 bg-primary text-primary-foreground rounded-lg shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-bottom-8">
          <Check className="h-5 w-5" />
          <p>Standard deleted successfully</p>
        </div>
      )}
    </>
  );
}
