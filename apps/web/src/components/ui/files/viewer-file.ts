import type { Person } from "@devidian/shared";

export interface ViewerFile {
  id: string;
  name: string;
  size?: number;
  author?: Person | null;
  createdAt?: string;
}
