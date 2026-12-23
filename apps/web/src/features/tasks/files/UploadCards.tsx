import { UploadCard } from "../../../components/ui/files/UploadCard.js";
import type { Upload } from "./use-uploads.js";

export function UploadCards({ uploads }: { uploads: Upload[] }) {
  return uploads.map(({ key, name, progress, error, cancel, retry }) => (
    <UploadCard
      key={key}
      name={name}
      progress={progress}
      error={error}
      onCancel={cancel}
      onRetry={retry}
    />
  ));
}
