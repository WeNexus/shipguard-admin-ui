import CodeMirror from "@uiw/react-codemirror";
import { graphqlLanguageSupport } from "cm6-graphql";
import { SHeading } from "../../components/ui";
import { EDITOR_HEIGHT } from "./type";

interface QueryEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

/**
 * The document being sent.
 *
 * `graphqlLanguageSupport()` — highlighting only — rather than cm6-graphql's full `graphql(schema)`
 * extension: the latter bundles schema-driven lint and autocomplete, and with no schema loaded it
 * marks every field as unknown. We have no schema here (the target is a different merchant's shop on
 * every run), so the choice is honest highlighting or a wall of false errors.
 */
export default function QueryEditor({
  value,
  onChange,
  disabled,
}: QueryEditorProps) {
  return (
    <>
      {/* As tall as the Result header with its Copy button, so the two editors line up. */}
      <div className="flex min-h-7 items-center">
        <SHeading>Query</SHeading>
      </div>
      <div className="border border-pui-border bg-pui-surface rounded-pui-control overflow-hidden mt-1">
        <CodeMirror
          // Without this CodeMirror takes the page's shadow root as its root and puts its styles
          // there, where they cannot reach the editor.
          root={document}
          value={value}
          height={EDITOR_HEIGHT}
          extensions={[graphqlLanguageSupport()]}
          editable={!disabled}
          onChange={onChange}
          basicSetup={{ foldGutter: false }}
        />
      </div>
    </>
  );
}
