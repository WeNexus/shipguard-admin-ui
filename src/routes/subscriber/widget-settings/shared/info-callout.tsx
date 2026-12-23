import { SParagraph } from "../../../../components/ui";

const InfoCallout = ({ title, body }: { title: string; body: string }) => (
  <div className="flex flex-col gap-1 rounded-pui-control bg-pui-surface-subdued p-3">
    <SParagraph fontWeight="medium">{title}</SParagraph>
    <SParagraph fontSize="small" color="subdued">
      {body}
    </SParagraph>
  </div>
);

export default InfoCallout;
