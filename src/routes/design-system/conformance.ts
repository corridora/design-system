import { components } from '../../gallery/catalog';

export const conformance = {
  purpose: 'Explore shared components with synthetic examples',
  components: components.map(component => component.name),
} as const;
