import { JsonSheetImporter } from "@/components/admin/json-sheet-importer";

export default function CreateDsaSheetPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Create DSA Sheet
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Paste AI-normalized JSON to validate, preview duplicate matches, and publish a new DSA sheet.
        </p>
      </div>
      <JsonSheetImporter />
    </div>
  );
}
