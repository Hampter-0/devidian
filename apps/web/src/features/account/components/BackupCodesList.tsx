import { Copy, Download } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";

interface BackupCodesListProps {
  codes: string[];
  onDone: () => void;
}

function download(codes: string[]) {
  const file = new Blob([`${codes.join("\n")}\n`], { type: "text/plain" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "backup-codes.txt";
  link.click();
  URL.revokeObjectURL(link.href);
}

export function BackupCodesList({ codes, onDone }: BackupCodesListProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        Save these somewhere safe, like a password manager. Each code signs you in once if you lose
        your phone. You won't see them again.
      </p>
      <ul
        aria-label="Backup codes"
        className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-panel-raised p-4 font-mono text-sm"
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() => void navigator.clipboard.writeText(codes.join("\n"))}
        >
          <Copy /> Copy
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            download(codes);
          }}
        >
          <Download /> Download
        </Button>
        <Button className="ml-auto" onClick={onDone}>
          I saved them
        </Button>
      </div>
    </div>
  );
}
