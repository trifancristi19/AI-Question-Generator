import FileUploadPage from "@/components/file-upload";
import { ComplianceStandardsBar } from "@/components/compliance-standards-bar";

export default function Home() {
  // fetch()
  return (
    <main className="flex min-h-screen flex-col items-center justify-between p-4 md:p-8">
      <div className="w-full max-w-6xl space-y-8">
        <ComplianceStandardsBar />
        <FileUploadPage />
      </div>
    </main>
  );
}
