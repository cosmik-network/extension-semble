import {
  Anchor,
  Avatar,
  Badge,
  Card,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from "@mantine/core";
import { useInViewport } from "@mantine/hooks";
import { RiRobot2Fill } from "react-icons/ri";
import type { UrlSaver } from "../../../../lib/savers";
import { sembleProfileUrl } from "../../../../lib/sembleWeb";
import { getRelativeTime } from "../../../../lib/time";
import { FollowButton } from "../FollowButton";
import classes from "../../styles/linkCard.module.css";

/**
 * A person, laid out as on the web app's profile cards. The name's link
 * stretches over the whole card; the Follow button stacks above that link.
 */
export function ProfileCard(props: {
  profile: UrlSaver;
  /** Whether to offer following them: not for yourself. */
  canFollow: boolean;
}) {
  const { profile } = props;
  // A long list would otherwise ask for every follow state at once
  const { ref, inViewport } = useInViewport<HTMLDivElement>();

  return (
    <Card
      ref={ref}
      withBorder
      radius="lg"
      p="sm"
      pos="relative"
      className={classes.root}
    >
      <Stack gap="xxs">
        <Group
          gap="xs"
          wrap="nowrap"
          justify="space-between"
          align="flex-start"
        >
          <Group gap="xs" wrap="nowrap" miw={0}>
            <Avatar
              src={profile.avatarUrl?.replace("avatar", "avatar_thumbnail")}
              name={profile.name || profile.handle}
              alt=""
            />
            <Stack gap={0} miw={0}>
              <Group gap="xxs" wrap="nowrap">
                <Anchor
                  href={sembleProfileUrl(profile.handle)}
                  target="_blank"
                  rel="noreferrer"
                  underline="never"
                  c="bright"
                  fz="sm"
                  fw={600}
                  lineClamp={1}
                  className={classes.link}
                >
                  {profile.name || profile.handle}
                </Anchor>
                {profile.isBot && (
                  <Tooltip label="Bot account">
                    <ThemeIcon
                      size="xs"
                      variant="transparent"
                      color="gray"
                      pos="relative"
                      role="img"
                      aria-label="Bot account"
                      className={classes.actions}
                    >
                      <RiRobot2Fill size={14} />
                    </ThemeIcon>
                  </Tooltip>
                )}
              </Group>
              <Text fz="sm" fw={600} c="dimmed" lineClamp={1}>
                @{profile.handle}
              </Text>
            </Stack>
          </Group>
          <Text fz="xs" c="dimmed" flex="none">
            {getRelativeTime(profile.savedAt)}
          </Text>
        </Group>

        {(profile.followsYou || props.canFollow) && (
          // Holds the button's height, so the card doesn't grow as it loads
          <Group gap="xs" mih={22}>
            {profile.followsYou && (
              <Badge variant="light" color="gray" radius="md">
                Follows you
              </Badge>
            )}
            {props.canFollow && (
              <Group pos="relative" className={classes.actions}>
                <FollowButton user={profile} enabled={inViewport} />
              </Group>
            )}
          </Group>
        )}

        {profile.description && (
          <Text fz="sm" lineClamp={2}>
            {profile.description}
          </Text>
        )}
      </Stack>
    </Card>
  );
}
