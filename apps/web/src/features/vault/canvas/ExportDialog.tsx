import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { Segments } from "../../../components/ui/Segments.js";
import { Switch } from "../../../components/ui/Switch.js";
import { ExportRow } from "./ExportRow.js";
import { USUAL_PICTURE, type PictureOptions } from "./export-image.js";

const choices = <T extends string>(names: Record<T, string>) =>
  (Object.entries(names) as [T, string][]).map(([value, label]) => ({ value, label }));

const PARTS = choices({ all: "Whole canvas", selection: "Selection" });
const TYPES = choices({ png: "PNG", svg: "SVG", pdf: "PDF" });
const SCALES = choices({ "1": "1x", "2": "2x", "3": "3x" });
const THEMES = choices({ dark: "Dark", light: "Light" });

export type ExportPart = "all" | "selection";

function themeOf(light: boolean) {
  if (light) {
    return "light";
  }
  return "dark";
}

interface ExportDialogProps {
  part: ExportPart;
  // Whether there is a selection to choose for.
  chosen: boolean;
  onExport: (options: PictureOptions) => Promise<void>;
  onClose: () => void;
}

export function ExportDialog({ part, chosen, onExport, onClose }: ExportDialogProps) {
  const [options, setOptions] = useState({ ...USUAL_PICTURE, onlyChosen: part === "selection" });
  const [busy, setBusy] = useState(false);
  const { type, scale, background, light, onlyChosen } = options;
  const set = (changes: Partial<PictureOptions>) => {
    setOptions((before) => ({ ...before, ...changes }));
  };
  let shownPart: ExportPart = "all";
  if (onlyChosen) {
    shownPart = "selection";
  }

  async function save() {
    setBusy(true);
    await onExport(options);
    onClose();
  }

  return (
    <Dialog
      open
      title="Export"
      className="max-w-sm"
      onOpenChange={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={busy} onClick={() => void save()}>
            Export
          </Button>
        </>
      }
    >
      {chosen && (
        <ExportRow label="What">
          <Segments
            label="What"
            value={shownPart}
            options={PARTS}
            onChange={(value) => {
              set({ onlyChosen: value === "selection" });
            }}
          />
        </ExportRow>
      )}
      <ExportRow label="File">
        <Segments
          label="File"
          value={type}
          options={TYPES}
          onChange={(value) => {
            set({ type: value });
          }}
        />
      </ExportRow>
      {type !== "svg" && (
        <ExportRow label="Size">
          <Segments
            label="Size"
            value={String(scale)}
            options={SCALES}
            onChange={(value) => {
              set({ scale: Number(value) });
            }}
          />
        </ExportRow>
      )}
      <ExportRow label="Colours">
        <Segments
          label="Colours"
          value={themeOf(light)}
          options={THEMES}
          onChange={(value) => {
            set({ light: value === "light" });
          }}
        />
      </ExportRow>
      {type !== "pdf" && (
        <ExportRow label="Background">
          <Switch
            aria-label="Background"
            checked={background}
            onCheckedChange={(checked) => {
              set({ background: checked });
            }}
          />
        </ExportRow>
      )}
    </Dialog>
  );
}
