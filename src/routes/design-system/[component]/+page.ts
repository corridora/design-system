import { components } from '../../../gallery/catalog';

export const prerender = true;
export const trailingSlash = 'always';
export const entries = () => components.map(({ name }) => ({ component: name }));
