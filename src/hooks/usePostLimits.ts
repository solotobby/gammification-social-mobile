import { useMemo } from 'react';

import { limitsFor, withServerMedia, type PostLimits } from '../data/postLimits';
import { useLevels } from './useLevels';
import { useMe } from './useMe';

/**
 * What the signed-in account may put in a post: the level from `/user/me`,
 * with the media caps read from that level's row in `GET /user/levels` once
 * it has loaded (the static table in `postLimits.ts` covers the gap).
 */
export function usePostLimits(): PostLimits {
  const { data: me } = useMe();
  const { data: levels } = useLevels();
  return useMemo(() => {
    const base = limitsFor(me?.level);
    const row = levels?.levels?.find((l) => l.name?.toLowerCase() === base.level.toLowerCase());
    return withServerMedia(base, row);
  }, [me?.level, levels]);
}
