import { useRef, type ReactNode } from "react";
import { Card } from "../../../../components/ui/Card.js";
import { DownloadPictureMenu } from "../../../../components/ui/DownloadPictureMenu.js";
import type { PictureType } from "../../../../lib/pictures/picture-file.js";
import { saveElement } from "../../../../lib/pictures/save-element.js";

interface ChartCardProps {
  title: string;
  description: string;
  // Without a chart there is nothing to download.
  fileName?: string;
  children: ReactNode;
}

export function ChartCard({ title, description, fileName, children }: ChartCardProps) {
  const card = useRef<HTMLDivElement>(null);

  async function save(type: PictureType) {
    if (card.current && fileName) {
      await saveElement(card.current, fileName, type);
    }
  }

  return (
    <section aria-label={title}>
      <Card ref={card} className="space-y-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="font-medium">{title}</h2>
            <p className="text-sm text-text-muted">{description}</p>
          </div>
          {fileName && (
            <div data-screen-only>
              <DownloadPictureMenu label={`Download the ${title.toLowerCase()}`} onSave={save} />
            </div>
          )}
        </div>
        {children}
      </Card>
    </section>
  );
}
