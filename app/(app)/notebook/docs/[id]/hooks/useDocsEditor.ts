"use client";

import { useEffect, useMemo } from "react";
import { useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import { Mathematics } from "@tiptap/extension-mathematics";

import { ResizableImage } from "../lib/ResizableImage";

export function useDocsEditor(onUpdate?: () => void): Editor | null {
  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder: "Mulai menulis..." }),
      ResizableImage,

      /* ─── MATH ─── */
      Mathematics.configure({
        katexOptions: {
          throwOnError: false,
          strict: false,
          errorColor: "#dc2626",
        },
      }),
    ],
    []
  );

  const editor = useEditor({
    extensions,
    content: "<p></p>",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "focus:outline-none",
      },
    },
    onUpdate: () => onUpdate?.(),
  });

  useEffect(() => {
    return () => {
      editor?.destroy();
    };
  }, [editor]);

  return editor;
}