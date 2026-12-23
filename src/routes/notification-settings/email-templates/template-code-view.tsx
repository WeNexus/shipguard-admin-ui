import { liquid } from "@codemirror/lang-liquid";
import { EditorView } from "@codemirror/view";
import CodeMirror from "@uiw/react-codemirror";
import { SStack, SText, TextField } from "../../../components/ui";

// Same wrapping the merchant editor uses: email HTML has long lines, and the editor sits in a column
// beside the variables card, so sideways scrolling would hide the end of nearly every line.
const EXTENSIONS = [
  liquid(),
  EditorView.lineWrapping,
  EditorView.theme({
    "&": { width: "100%" },
    ".cm-scroller": { overflowX: "hidden" },
    ".cm-content": { overflowWrap: "anywhere" },
  }),
];

/**
 * The merchant's "Edit Code" view (textEditor.tsx), read-only. Default export so it can be
 * lazy-loaded — CodeMirror's Liquid/HTML grammar is only needed once someone opens the code.
 */
export default function TemplateCodeView({
  subject,
  body,
}: {
  subject: string;
  body: string;
}) {
  return (
    <SStack gap="base">
      <TextField
        label="Email Subject"
        value={subject}
        autoComplete="off"
        disabled
      />
      <SStack gap="small-400">
        <SText>Email Body (HTML)</SText>
        <div className="border border-pui-border rounded-pui-control overflow-hidden">
          {/* `root`: the editor mounts inside `s-*` elements, and without it CodeMirror can put
              its styles into one of their shadow roots, leaving the code unstyled. */}
          <CodeMirror
            value={body}
            extensions={EXTENSIONS}
            root={document}
            editable={false}
            readOnly
          />
        </div>
      </SStack>
    </SStack>
  );
}
