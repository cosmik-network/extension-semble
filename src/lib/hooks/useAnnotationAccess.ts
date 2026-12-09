import { useEffect, useState } from "react";
import {
  hasAnnotationAccess,
  watchAnnotationAccess,
} from "../annotationAccess";

/**
 * Whether annotations have the site access they need, kept current as it's
 * granted or removed (here, in the browser's settings, or anywhere else).
 * Undefined until the browser answers.
 */
export function useAnnotationAccess(): boolean | undefined {
  const [hasAccess, setHasAccess] = useState<boolean | undefined>();
  useEffect(() => {
    let active = true;
    const check = () =>
      void hasAnnotationAccess().then((value) => {
        if (active) setHasAccess(value);
      });
    check();
    const unwatch = watchAnnotationAccess(check);
    return () => {
      active = false;
      unwatch();
    };
  }, []);
  return hasAccess;
}
