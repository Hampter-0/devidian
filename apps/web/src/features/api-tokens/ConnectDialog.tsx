import { APP_NAME } from "@devidian/shared";
import { Button } from "../../components/ui/Button.js";
import { CopyField } from "../../components/ui/CopyField.js";
import { Dialog } from "../../components/ui/Dialog.js";
import { Label } from "../../components/ui/Label.js";

interface ConnectDialogProps {
  secret: string;
  onClose: () => void;
}

// How most assistants keep the servers they use.
function configFor(url: string, secret: string) {
  const server = { type: "http", url, headers: { Authorization: `Bearer ${secret}` } };
  return JSON.stringify({ mcpServers: { [APP_NAME.toLowerCase()]: server } }, null, 2);
}

export function ConnectDialog({ secret, onClose }: ConnectDialogProps) {
  const url = `${window.location.origin}/api/mcp`;
  const config = configFor(url, secret);
  return (
    <Dialog
      open
      onOpenChange={onClose}
      title="Copy your token"
      description="It is only shown now. Whoever has it can work as you, so keep it to yourself."
      footer={<Button onClick={onClose}>I copied it</Button>}
    >
      <div className="space-y-2">
        <Label>Token</Label>
        <CopyField label="Token" value={secret} />
      </div>
      <div className="space-y-2">
        <Label>MCP server for your AI assistant</Label>
        <CopyField label="MCP server" value={url} />
      </div>
      <div className="space-y-2">
        <Label>Or both, for an assistant with a settings file</Label>
        <CopyField label="Settings file" value={config} />
      </div>
    </Dialog>
  );
}
