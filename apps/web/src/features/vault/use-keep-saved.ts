import { useBlocker } from "@tanstack/react-router";
import { useEffect } from "react";
import type { Saver } from "./note-saver.js";

// Saves what is left when you leave, and asks before anything gets lost.
export function useKeepSaved(saver: Saver, uploading = false) {
  useBlocker({
    shouldBlockFn: async () => {
      if (uploading && !window.confirm("Files are still uploading. Leave this note anyway?")) {
        return true;
      }
      if (await saver.flush()) {
        return false;
      }
      return !window.confirm("This note isn't saved. Leave it anyway?");
    },
    enableBeforeUnload: () => uploading || saver.isDirty(),
  });

  useEffect(() => {
    function saveWhenHidden() {
      if (document.visibilityState === "hidden") {
        void saver.flush();
      }
    }
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", saveWhenHidden);
    };
  }, [saver]);
}
