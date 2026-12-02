import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import { FontFamily } from "@tiptap/extension-font-family";
import Placeholder from "@tiptap/extension-placeholder";
import { PaginationPlus } from "tiptap-pagination-plus";

import { ResizableImage } from "./ResizableImage";

export const APP_BG = "#eaeaea";

export const PAGE = {
  width: 794,
  height: 1123,
  gap: 24,
  marginTop: 80,
  marginBottom: 80,
  marginLeft: 96,
  marginRight: 96,
} as const;

export const FontSize = TextStyle.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      fontSize: {
        default: null,
        parseHTML: (el: HTMLElement) => el.style.fontSize || null,
        renderHTML: (attrs: Record<string, unknown>) => {
          if (!attrs.fontSize) return {};
          return { style: `font-size: ${attrs.fontSize}` };
        },
      },
    };
  },
});

export function buildExtensions() {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: false,
      underline: false,
    }),
    Underline,
    FontSize,
    Color,
    FontFamily,
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Link.configure({
      openOnClick: false,
      autolink: true,
      HTMLAttributes: {
        rel: "noopener noreferrer nofollow",
        target: "_blank",
      },
    }),
    Placeholder.configure({
      placeholder: "Mulai menulis…",
      emptyEditorClass: "is-editor-empty",
    }),
    ResizableImage,
    PaginationPlus.configure({
      enabled: true,
      pageHeight: PAGE.height,
      pageWidth: PAGE.width,
      pageGap: PAGE.gap,
      pageGapBorderSize: 0,
      pageGapBorderColor: APP_BG,
      pageBreakBackground: APP_BG,
      marginTop: PAGE.marginTop,
      marginBottom: PAGE.marginBottom,
      marginLeft: PAGE.marginLeft,
      marginRight: PAGE.marginRight,
      contentMarginTop: 0,
      contentMarginBottom: 0,
      headerLeft: "",
      headerRight: "",
      footerLeft: "",
      footerRight: "",
      customHeader: {},
      customFooter: {},
    } as any),
  ];
}