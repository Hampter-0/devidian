import { TWO_FACTOR_NEEDED } from "@devidian/shared";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { clearSessionCache } from "./session.api.js";

// An admin can start to require it while someone has the app open.
export function useTwoFactorNeeded() {
  const router = useRouter();
  useEffect(() => {
    function checkAgain() {
      clearSessionCache();
      void router.invalidate();
    }
    window.addEventListener(TWO_FACTOR_NEEDED, checkAgain);
    return () => {
      window.removeEventListener(TWO_FACTOR_NEEDED, checkAgain);
    };
  }, [router]);
}
