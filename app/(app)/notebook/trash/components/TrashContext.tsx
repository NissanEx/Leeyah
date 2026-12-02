"use client";

import { createContext, useContext } from "react";
import type { Folder, Note } from "@/lib/notebook";

export type TrashContextValue = {
  /* Data */
  folders: Folder[];
  notes: Note[];
  loading: boolean;
  error: string;

  /* State */
  processing: string | null;
  totalItems: number;

  /* Handlers */
  loadTrash: () => Promise<void>;
  handleRestoreFolder: (id: string) => Promise<void>;
  handleDeleteFolderPermanent: (id: string) => Promise<void>;
  handleRestoreNote: (id: string) => Promise<void>;
  handleDeleteNotePermanent: (id: string) => Promise<void>;
  handleEmptyTrash: () => Promise<void>;
};

export const TrashContext = createContext<TrashContextValue | null>(null);

export function useTrash() {
  const ctx = useContext(TrashContext);
  if (!ctx) {
    throw new Error("useTrash harus dipakai di dalam TrashLayout");
  }
  return ctx;
}