import { components } from '../../gallery/catalog';

export const conformance = {
  fieldHelp: 'Field previews demonstrate label tooltips with accessible descriptions; inline help remains supported.',
  purpose: 'Explore shared components with synthetic examples',
  components: components.map(component => component.name),
} as const;
