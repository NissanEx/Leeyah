import { Node, mergeAttributes } from "@tiptap/core";

export type ColumnsOptions = {
  HTMLAttributes: Record<string, unknown>;
};

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    columns: {
      setColumns: (count: number, separator?: boolean) => ReturnType;
      unsetColumns: () => ReturnType;
      toggleColumnSeparator: () => ReturnType;
    };
  }
}

export const Columns = Node.create<ColumnsOptions>({
  name: "columns",
  group: "block",
  content: "block+",
  defining: true,

  addOptions() {
    return { HTMLAttributes: {} };
  },

  addAttributes() {
    return {
      count: {
        default: 2,
        parseHTML: (el) => parseInt(el.getAttribute("data-count") || "2", 10),
        renderHTML: (attrs) => ({ "data-count": attrs.count }),
      },
      separator: {
        default: false,
        parseHTML: (el) => el.getAttribute("data-separator") === "true",
        renderHTML: (attrs) => ({ "data-separator": attrs.separator }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-columns]" }];
  },

  renderHTML({ HTMLAttributes }) {
    const count = HTMLAttributes.count || 2;
    const separator = HTMLAttributes.separator === true;
    const rule = separator ? "column-rule: 1px solid #e5e7eb;" : "";
    return [
      "div",
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        "data-columns": "",
        style: `column-count: ${count}; column-gap: 2em; ${rule}`,
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setColumns:
        (count: number, separator = false) =>
        ({ commands }) => {
          return commands.wrapIn(this.name, { count, separator });
        },
      unsetColumns:
        () =>
        ({ commands }) => {
          return commands.lift(this.name);
        },
      toggleColumnSeparator:
        () =>
        ({ commands, editor }) => {
          const current = editor.getAttributes("columns").separator;
          return commands.updateAttributes("columns", {
            separator: !current,
          });
        },
    };
  },
});