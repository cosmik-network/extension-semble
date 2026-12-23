import { Card, Group, Skeleton, Stack } from "@mantine/core";

export function NoteItemSkeleton() {
  return (
    <Card withBorder radius="lg" p="sm">
      <Stack>
        <Stack gap="xs">
          <Skeleton h={14} />
          <Skeleton h={14} w="70%" />
        </Stack>
        <Group gap="xs" wrap="nowrap">
          <Skeleton h={26} w={26} radius="md" />
          <Skeleton h={14} w={120} />
        </Group>
      </Stack>
    </Card>
  );
}
