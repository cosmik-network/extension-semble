import { Anchor, Avatar, Group, Stack, Text } from "@mantine/core";
import { useInViewport } from "@mantine/hooks";
import type { UrlSaver } from "../../../../lib/savers";
import { sembleProfileUrl } from "../../../../lib/sembleWeb";
import { FollowButton } from "../FollowButton";
import classes from "./SaversDrawer.module.css";

export function SaverItem(props: {
  saver: UrlSaver;
  /** Whether to offer following them: not for yourself. */
  canFollow: boolean;
}) {
  const { saver } = props;
  // A long list would otherwise ask for every saver's profile at once
  const { ref, inViewport } = useInViewport<HTMLDivElement>();
  return (
    <Group
      ref={ref}
      gap="xs"
      wrap="nowrap"
      pl={4}
      // Keeps the button clear of the scrollbar
      pr="sm"
      py={2}
      bdrs="md"
      className={classes.item}
    >
      <Anchor
        href={sembleProfileUrl(saver.handle)}
        target="_blank"
        rel="noreferrer"
        underline="never"
        c="inherit"
        display="block"
        flex={1}
        miw={0}
      >
        <Group gap="xxs" wrap="nowrap" miw={0}>
          <Avatar
            src={saver.avatarUrl}
            name={saver.name}
            size="md"
            radius="md"
          />
          <Stack gap={0} miw={0}>
            <Text fz="xs" fw={600} c="bright" lineClamp={1}>
              {saver.name || saver.handle}
            </Text>
            <Text fz="xs" fw={500} c="dimmed" lineClamp={1}>
              @{saver.handle}
            </Text>
          </Stack>
        </Group>
      </Anchor>
      {props.canFollow && <FollowButton user={saver} enabled={inViewport} />}
    </Group>
  );
}
