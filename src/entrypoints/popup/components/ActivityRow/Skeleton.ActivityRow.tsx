import { Card, Group, Skeleton, Stack } from "@mantine/core";
import classes from "./ActivityRow.module.css";

/** Loading placeholder mirroring {@link ActivityRow}'s structure. */
export function ActivityRowSkeleton() {
  return (
    <Stack gap="xs" pt={10} pb="lg">
      <Card radius="lg" p="xs" className={classes.header}>
        <Group gap="xs" wrap="nowrap">
          <Skeleton height={38} width={38} radius="md" flex="none" />
          <Stack gap={8} flex={1}>
            <Skeleton height={14} width="80%" radius="xl" />
            <Skeleton height={10} width={32} radius="xl" />
          </Stack>
        </Group>
      </Card>
      {/* what it's about */}
      <Skeleton height={110} radius="lg" />
    </Stack>
  );
}
