import { Card, Image } from "@mantine/core";
import { type ReactNode, useState } from "react";

/** A page's image in a small bordered square, or the fallback once it fails. */
export function Thumbnail(props: {
  src?: string;
  size: number;
  fallback?: ReactNode;
}) {
  // Remember which src failed, so a new one gets its own try
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = props.src;
  if (!src || failedSrc === src) return props.fallback ?? null;
  return (
    <Card
      p={0}
      radius="md"
      withBorder
      w={props.size}
      h={props.size}
      style={{ flexShrink: 0 }}
    >
      <Image
        src={src}
        alt=""
        h="100%"
        fit="cover"
        onError={() => setFailedSrc(src)}
      />
    </Card>
  );
}
