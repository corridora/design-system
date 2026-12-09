import { components } from '../../gallery/catalog';

export const conformance = {
  destinationHeaders: 'Editable and disabled header rows demonstrate add/remove, sensitive masking, and keep/replace stored values with host-owned serialization.',
  fieldHelp: 'Field previews demonstrate label tooltips with accessible descriptions; inline help remains supported.',
  purpose: 'Explore shared components with synthetic examples',
  components: components.map(component => component.name),
} as const;
