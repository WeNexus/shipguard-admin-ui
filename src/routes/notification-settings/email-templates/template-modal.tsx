import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Modal,
  SBox,
  SButton,
  SHeading,
  SIcon,
  SParagraph,
  SSpinner,
  SStack,
  SText,
} from "../../../components/ui";
import type { EmailTemplate } from "../type";
import {
  renderEmailTemplate,
  TEMPLATE_VARIABLES,
  templateLabel,
  templateParameters,
} from "./template-preview";

const TemplateCodeView = lazy(() => import("./template-code-view"));

const MIN_PREVIEW_HEIGHT = 480;

function TemplateVariables({ template }: { template: EmailTemplate }) {
  return (
    <SBox border="base" borderRadius="base" padding="base">
      <SStack gap="small">
        <SStack gap="small-400">
          <SHeading>Template variables</SHeading>
          <SParagraph fontSize="small" color="subdued">
            Each is replaced with the real value when the email is sent.
          </SParagraph>
        </SStack>
        <SStack gap="small-200">
          {TEMPLATE_VARIABLES[template.name].map((variable) => (
            <SBox
              key={variable.key}
              background="subdued"
              border="base"
              borderRadius="base"
              padding="small-200"
            >
              <div className="flex items-center justify-between gap-3">
                <SText fontSize="small" fontWeight="medium">
                  {variable.name}
                </SText>
                <code className="cursor-text font-mono text-xs select-all text-pui-text-subdued">
                  {variable.key}
                </code>
              </div>
            </SBox>
          ))}
        </SStack>
      </SStack>
    </SBox>
  );
}

/**
 * The merchant's template modal (components/emailTemplate/index.tsx) without its save bar:
 * preview ⇄ code on the left, merge tags on the right. The merchant uses an App Bridge "max"
 * modal; the admin has no App Bridge, so this is Polaris' largest modal.
 */
export default function TemplateModal({
  template,
  logo,
  onClose,
}: {
  template: EmailTemplate | null;
  logo: string | null;
  onClose: () => void;
}) {
  const [codeView, setCodeView] = useState(false);
  const [html, setHtml] = useState("");
  const [height, setHeight] = useState(MIN_PREVIEW_HEIGHT);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setCodeView(false);
    setHtml("");
    setHeight(MIN_PREVIEW_HEIGHT);
    if (!template) return;

    let cancelled = false;
    renderEmailTemplate(
      template.body,
      templateParameters(template.name, logo),
    ).then((rendered) => {
      if (!cancelled) setHtml(rendered);
    });
    return () => {
      cancelled = true;
    };
  }, [template, logo]);

  // Grow the frame to the email instead of scrolling inside it — the email is read whole. srcDoc is
  // same-origin, so its document is measurable. Re-measured once images (the logo) finish loading.
  const measure = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    if (!doc?.body) return;
    doc.documentElement.style.overflow = "hidden";
    const content = Math.max(
      doc.body.scrollHeight,
      doc.documentElement.scrollHeight,
    );
    setHeight(Math.max(content, MIN_PREVIEW_HEIGHT));
    doc.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", measure, { once: true });
    });
  }, []);

  return (
    <Modal
      open={template !== null}
      onClose={onClose}
      size="large-100"
      title={
        template ? `${templateLabel(template.name)} template` : "Email template"
      }
    >
      {template && (
        // Tailwind grid, not SGrid: the two columns stack on narrow screens, as before.
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <SBox border="base" borderRadius="base" padding="base">
            <SStack gap="small">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SIcon type={codeView ? "code" : "view"} />
                  <SHeading>{codeView ? "Email code" : "Preview"}</SHeading>
                </div>
                <SButton
                  variant="primary"
                  onClick={() => setCodeView((code) => !code)}
                >
                  {codeView ? "Preview" : "View Code"}
                </SButton>
              </div>

              {codeView ? (
                <Suspense
                  fallback={
                    <div className="flex justify-center p-8">
                      <SSpinner accessibilityLabel="Loading editor" />
                    </div>
                  }
                >
                  <TemplateCodeView
                    subject={template.subject}
                    body={template.body}
                  />
                </Suspense>
              ) : (
                <SStack gap="small">
                  <SStack gap="small-400">
                    <SText fontSize="small" color="subdued">
                      Email subject
                    </SText>
                    <SBox
                      background="subdued"
                      border="base"
                      borderRadius="base"
                      padding="small"
                    >
                      <SParagraph fontWeight="medium">
                        {template.subject || "No subject set"}
                      </SParagraph>
                    </SBox>
                  </SStack>
                  <div className="overflow-hidden rounded-pui-control border border-pui-border bg-pui-surface">
                    <iframe
                      key={template.name}
                      ref={frameRef}
                      srcDoc={html}
                      title="Email preview"
                      onLoad={measure}
                      scrolling="no"
                      style={{ height }}
                      className="block w-full"
                    />
                  </div>
                </SStack>
              )}
            </SStack>
          </SBox>
          <TemplateVariables template={template} />
        </div>
      )}
    </Modal>
  );
}
