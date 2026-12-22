import { Card, Group, Skeleton, Stack } from "@mantine/core";

/** Loading placeholder mirroring {@link ProfileCard}'s structure. */
export function ProfileCardSkeleton() {
  return (
    <Card withBorder radius="lg" p="sm">
      <Stack gap="xs">
        <Group gap="xs" wrap="nowrap">
          <Skeleton height={38} width={38} radius="md" />
          {/* name and handle */}
          <Stack gap={6} flex={1}>
            <Skeleton height={12} width="40%" radius="xl" />
            <Skeleton height={12} width="55%" radius="xl" />
          </Stack>
          {/* follow button */}
          <Skeleton height={30} width={70} radius="xl" />
        </Group>
        {/* bio */}
        <Skeleton height={12} width="90%" radius="xl" />
      </Stack>
    </Card>
  );
}
