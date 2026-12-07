import { Group, Skeleton } from "@mantine/core";

/** The note author row's shape while the authored notes load. */
export function AnnotationNoteAuthorSkeleton() {
  return (
    <Group gap={6} wrap="nowrap">
      <Skeleton w={20} h={20} radius="sm" />
      <Skeleton w={90} h={10} radius="xl" />
    </Group>
  );
}
