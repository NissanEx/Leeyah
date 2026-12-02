import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { TYPO_DICT } from "./typoDictionary";

/* Gabung kamus EN + ID (ID menang kalau bentrok) */
const MERGED_DICT: Record<string, string> = {
  ...TYPO_DICT.en,
  ...TYPO_DICT.id,
};

export type TypoDetectorOptions = {
  enabled: boolean;
};

/* Flag global — disinkron via command dari editor */
let typoEnabled = true;

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    typoDetector: {
      setTypoEnabled: (enabled: boolean) => ReturnType;
      toggleTypo: () => ReturnType;
    };
  }
}

export const TypoDetector = Extension.create<TypoDetectorOptions>({
  name: "typoDetector",

  addOptions() {
    return {
      enabled: true,
    };
  },

  onCreate() {
    typoEnabled = this.options.enabled;
  },

   addCommands() {
    return {
      setTypoEnabled:
        (enabled: boolean) =>
        ({ editor }) => {
          typoEnabled = enabled;
          // Trigger re-render tanpa transaction baru
          // (cukup panggil queueMicrotask biar ProseMirror refresh decoration)
          queueMicrotask(() => {
            editor.view.dispatch(
              editor.state.tr.setMeta("typoRefresh", Date.now())
            );
          });
          return true;
        },
      toggleTypo:
        () =>
        ({ editor }) => {
          typoEnabled = !typoEnabled;
          queueMicrotask(() => {
            editor.view.dispatch(
              editor.state.tr.setMeta("typoRefresh", Date.now())
            );
          });
          return true;
        },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("typoDetector"),

        /* ============================================================
           DECORATION — garis merah di bawah typo
           ============================================================ */
        state: {
          init: () => DecorationSet.empty,
          apply: (tr, _old, _oldState, newState) => {
            // Skip decoration saat disabled
            if (!typoEnabled) return DecorationSet.empty;

            // Recompute kalau ada perubahan dokumen atau meta refresh
            if (!tr.docChanged && !tr.getMeta("typoRefresh")) {
              return _old;
            }

            const decorations: Decoration[] = [];

            newState.doc.descendants((node, pos) => {
              if (!node.isText) return;
              const text = node.text ?? "";
              const regex = /\b[a-zA-Z]{2,15}\b/g;
              let m: RegExpExecArray | null;

              while ((m = regex.exec(text)) !== null) {
                const word = m[0].toLowerCase();
                if (MERGED_DICT[word]) {
                  const from = pos + m.index;
                  const to = from + m[0].length;
                  decorations.push(
                    Decoration.inline(from, to, {
                      class: "typo-underline",
                    })
                  );
                }
              }
            });

            return DecorationSet.create(newState.doc, decorations);
          },
        },

        props: {
          decorations(state) {
            return this.getState(state);
          },

          /* ============================================================
             AUTO-CORRECT saat user ketik spasi / tanda baca
             ============================================================ */
          handleTextInput(view, from, _to, text) {
            if (!typoEnabled) return false;

            // Trigger hanya saat user ketik spasi / tanda baca
            if (!/[\s\.,!?;:]/.test(text)) return false;

            const state = view.state;
            const $from = state.doc.resolve(from);

            // Ambil teks sebelum cursor di parent (paragraph)
            const textBefore = $from.parent.textBetween(
              0,
              $from.parentOffset,
              undefined,
              "\ufffc"
            );

            const match = textBefore.match(/(\S+)$/);
            if (!match) return false;

            const lastWordRaw = match[1];
            const lastWord = lastWordRaw
              .toLowerCase()
              .replace(/[^a-z]/g, "");

            const suggestion = MERGED_DICT[lastWord];
            if (!suggestion) return false;

            const wordStart = from - lastWordRaw.length;
            const tr = state.tr.insertText(
              suggestion + text,
              wordStart,
              from
            );
            view.dispatch(tr);
            return true;
          },
        },
      }),
    ];
  },
});