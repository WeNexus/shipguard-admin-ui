import {
  SParagraph,
  STable,
  STableBody,
  STableCell,
  STableHeader,
  STableHeaderRow,
  STableRow,
  SText,
  SThumbnail,
} from "../../../../components/ui";
import SettingCard from "./setting-card";
import type { ExcludedProduct } from "../types";

const variantSubtext = (product: ExcludedProduct) => {
  const selected = product.selectedVariants;
  if (selected === product.totalVariants) return null;
  return `${selected} ${selected === 1 ? "Variant" : "Variants"} Selected`;
};

const ProductExclusions = ({ products }: { products: ExcludedProduct[] }) => (
  <SettingCard
    icon="disabled"
    title="Product Exclusions"
    subtitle="Products excluded from insurance coverage"
  >
    <SParagraph>
      Set conditions to exclude products from the insurance widget
    </SParagraph>
    {products.length === 0 ? (
      <SParagraph color="subdued">No products excluded.</SParagraph>
    ) : (
      <STable>
        <STableHeaderRow>
          <STableHeader listSlot="primary">Product</STableHeader>
        </STableHeaderRow>
        <STableBody>
          {products.map((product) => (
            <STableRow key={product.id}>
              <STableCell>
                <div className="flex items-center gap-3">
                  {/* Without a src, s-thumbnail draws its own image placeholder. */}
                  <SThumbnail
                    size="small"
                    src={product.image ?? undefined}
                    alt={product.title}
                  />
                  <div className="flex min-w-0 flex-col">
                    <SText fontWeight="semibold">{product.title}</SText>
                    {variantSubtext(product) && (
                      <SText fontSize="small" color="subdued">
                        {variantSubtext(product)}
                      </SText>
                    )}
                  </div>
                </div>
              </STableCell>
            </STableRow>
          ))}
        </STableBody>
      </STable>
    )}
  </SettingCard>
);

export default ProductExclusions;
