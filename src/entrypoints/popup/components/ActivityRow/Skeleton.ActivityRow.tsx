import { Group, Skeleton, Stack } from "@mantine/core";

export function ActivityRowSkeleton() {
  return (
    <Stack gap="xs" pb="md">
      <Group gap={8} wrap="nowrap">
        <Skeleton height={32} width={32} radius="md" style={{ flexShrink: 0 }} />
        <Stack gap={6} flex={1}>
          <Skeleton height={10} width="80%" radius="sm" />
          <Skeleton height={10} width={40} radius="sm" />
        </Stack>
      </Group>
      <Skeleton height={64} radius="lg" />
    </Stack>
  );
}
