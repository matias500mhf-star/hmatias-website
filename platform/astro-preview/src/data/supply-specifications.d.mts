export interface PublicSupplySpecificationItem {
  id: string;
  name: string;
  name_pt?: string;
  category: string;
  subcategory?: string;
  specification?: string;
  specification_pt?: string;
}

export declare function referenceOf(item: Pick<PublicSupplySpecificationItem, "name_pt">): string;
export declare function specificationForPt(item: PublicSupplySpecificationItem): string;
