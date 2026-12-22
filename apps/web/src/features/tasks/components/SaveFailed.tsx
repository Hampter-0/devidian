import { Alert } from "../../../components/ui/Alert.js";

export function SaveFailed() {
  return (
    <div className="px-6 pb-3 md:px-10">
      <Alert>Something went wrong. Reload the page and try again.</Alert>
    </div>
  );
}
