import { pageFor, type Perm } from '../config/pages';

/** the permission a page needs (from config/pages), or null when any signed-in user may open it */
export function permissionFor(pathname: string): Perm | null {
  return pageFor(pathname)?.def.permission ?? null;
}
