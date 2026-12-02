import { useEffect, useMemo, useState } from "react";
import { useApi } from "../../contexts/ApiContext";
import { useToast } from "../../contexts/ToastContext";
import Button from "../../components/common/Button";
import CommonLoader from "../../components/common/CommonLoader";
import FilePreviewModal from "../../components/common/FilePreviewModal";
import DocumentSigningList from "../../components/documents/DocumentSigningList";

const collectProfileFiles = (profile = {}, userDocuments = {}) => {
  const rows = [];
  const append = (documents, prefix) => Object.entries(documents || {}).forEach(([key, value]) => {
    (Array.isArray(value) ? value : [value]).filter((file) => file?.url).forEach((file, index) => rows.push({
      key: `${prefix}-${key}-${index}`,
      label: `${prefix ? `${prefix} — ` : ""}${key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase())}${Array.isArray(value) ? ` ${index + 1}` : ""}`,
      file,
    }));
  });
  append(userDocuments, "Account");
  append(profile.documents, "");
  (profile.qualifications || []).forEach((item) => append(item.documents, item.level || "Qualification"));
  (profile.previousEmployments || []).forEach((item) => append(item.documents, item.companyName || "Previous company"));
  return rows;
};

export default function HRMyDocuments() {
  const { hrApi } = useApi();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [access, setAccess] = useState(null);
  const [section, setSection] = useState("personal");
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const files = useMemo(() => collectProfileFiles(profile?.employeeProfile, profile?.documents), [profile]);

  useEffect(() => {
    let active = true;
    hrApi.getMyDocumentsProfile().then((response) => {
      if (!active) return;
      const data = response.data?.data || {};
      setProfile(data);
      setAccess(data.moduleAccess || {});
    }).catch((error) => {
      if (active) toast.error(error.response?.data?.message || "Unable to load your documents");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [hrApi, toast]);

  const deliver = async (file, label, download = false) => {
    try {
      const response = await hrApi.getMyDocumentFile(file.url, { download, name: file.name || label });
      if (download) {
        const objectUrl = URL.createObjectURL(response.data);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = file.name || label || "hr-document";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        return;
      }
      const mime = response.headers["content-type"] || response.data.type || "";
      const objectUrl = URL.createObjectURL(response.data);
      setPreview({ title: label, url: objectUrl, objectUrl, previewType: mime.includes("pdf") ? "pdf" : mime.startsWith("image/") ? "image" : "file" });
    } catch (error) { toast.error(error.response?.data?.message || `Unable to ${download ? "download" : "view"} document`); }
  };

  if (loading) return <CommonLoader text="Loading your documents…" />;
  const canView = access?.ownDocuments?.view === true || access?.ownDocuments === true;
  const canDownload = access?.ownDocuments?.download === true;

  return <div className="space-y-5">
    <section className="rounded-sm bg-white p-4 shadow-sm"><h1 className="text-xl font-bold">My Documents</h1><p className="mt-1 text-sm text-gray-500">View your saved profile documents and company signing documents.</p><div className="mt-3 flex flex-wrap gap-2"><Button text="My Profile Documents" variant={section === "personal" ? "primary" : "secondary"} onClick={() => setSection("personal")} /><Button text="Company Documents" variant={section === "company" ? "primary" : "secondary"} onClick={() => setSection("company")} /></div></section>
    {section === "company" ? <DocumentSigningList /> : !canView ? <p className="rounded border bg-white p-5 text-sm text-gray-500">Personal document access is disabled. Contact your administrator.</p> : !files.length ? <p className="rounded border bg-white p-5 text-sm text-gray-500">No profile documents are saved on your HR account yet.</p> : <section className="divide-y rounded border bg-white">{files.map(({ key, label, file }) => <div key={key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-gray-800">{label}</p><p className="mt-1 truncate text-xs text-gray-500">{file.name || "Saved document"}</p></div><div className="flex shrink-0 gap-3"><button type="button" onClick={() => deliver(file, label)} className="text-sm font-semibold text-[#f84525]">View</button>{canDownload && <button type="button" onClick={() => deliver(file, label, true)} className="text-sm font-semibold text-blue-700">Download</button>}</div></div>)}</section>}
    {preview && <FilePreviewModal {...preview} onClose={() => { URL.revokeObjectURL(preview.objectUrl); setPreview(null); }} />}
  </div>;
}
