import { Card, Group, Skeleton, Stack } from "@mantine/core";

/** Loading placeholder mirroring {@link ConnectionItem}'s structure. */
export function ConnectionItemSkeleton() {
  return (
    <Card withBorder radius="lg" p="xs">
      <Stack gap="xs">
        {/* domain and title */}
        <Stack gap={8}>
          <Skeleton height={12} width="30%" radius="xl" />
          <Skeleton height={14} width="80%" radius="xl" />
        </Stack>
        {/* note */}
        <Skeleton height={42} radius="md" />
        {/* label and curator */}
        <Group justify="space-between">
          <Skeleton height={18} width={84} radius="xl" />
          <Skeleton height={12} width={100} radius="xl" />
        </Group>
      </Stack>
    </Card>
  );
}
