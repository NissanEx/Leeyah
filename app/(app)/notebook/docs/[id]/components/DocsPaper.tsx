"use client";

import type { Editor } from "@tiptap/react";
import { EditorContent } from "@tiptap/react";
import DrawLayer from "./DrawLayer";
import DrawToolbar from "./DrawToolbar";

type Props = {
  editor: Editor;
  mode: "view" | "edit";
  onEditorClick?: () => void;
  noteId: string;
  drawMode: boolean;
  drawColor: string;
  drawSize: number;
  drawEraser: boolean;
  drawClearKey: number;
  drawUndoKey: number;
  onDrawColorChange: (c: string) => void;
  onDrawSizeChange: (s: number) => void;
  onDrawEraserChange: (v: boolean) => void;
  onDrawUndo: () => void;
  onDrawClear: () => void;
  onDrawExit: () => void;
};

export default function DocsPaper({
  editor,
  mode,
  onEditorClick,
  noteId,
  drawMode,
  drawColor,
  drawSize,
  drawEraser,
  drawClearKey,
  drawUndoKey,
  onDrawColorChange,
  onDrawSizeChange,
  onDrawEraserChange,
  onDrawUndo,
  onDrawClear,
  onDrawExit,
}: Props) {
  const editable = mode === "edit";

  return (
    <div className="docs-sheet-outer">
      {drawMode && (
        <DrawToolbar
          color={drawColor}
          size={drawSize}
          eraser={drawEraser}
          onColorChange={onDrawColorChange}
          onSizeChange={onDrawSizeChange}
          onEraserChange={onDrawEraserChange}
          onUndo={onDrawUndo}
          onClear={onDrawClear}
          onExit={onDrawExit}
        />
      )}

      <div
        className={`docs-sheet-wrap ${
          editable && !drawMode ? "cursor-text" : "cursor-pointer"
        }`}
        onClick={editable && !drawMode ? undefined : onEditorClick}
      >
        <div className={`docs-sheet-panel ${drawMode ? "draw-active" : ""}`}>
          <div className="docs-sheet-content">
            <EditorContent editor={editor} />
            <DrawLayer
              noteId={noteId}
              active={drawMode}
              color={drawColor}
              size={drawSize}
              eraser={drawEraser}
              clearKey={drawClearKey}
              undoKey={drawUndoKey}
            />
          </div>
        </div>
      </div>
    </div>
  );
}