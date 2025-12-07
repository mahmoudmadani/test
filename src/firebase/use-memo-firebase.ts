'use client';

import { useMemo } from 'react';
import isEqual from 'lodash.isequal';

// Custom hook to memoize Firestore queries
// This is necessary to prevent infinite loops in `useEffect` when a query object is a dependency
export const useMemoFirebase = <T>(factory: () => T, deps: any[]): T => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(factory, deepCompareEquals(deps));
};


// Custom hook to compare dependencies deeply
function deepCompareEquals(deps: any[]) {
    const ref = useMemo<any[]>(() => [], []);

    if (!isEqual(deps, ref)) {
        ref.length = 0;
        ref.push(...deps);
    }

    return ref;
}
