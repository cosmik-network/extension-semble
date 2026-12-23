import { Group, Stack, Text, ThemeIcon } from "@mantine/core";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { BiCollection, BiLink } from "react-icons/bi";
import { LuHighlighter } from "react-icons/lu";
import { domainFromUrl } from "../../../../lib/activeTab";
import { passageQuote } from "../../../../lib/annotations";
import type {
  CollectionResult,
  ConnectionTarget,
  PassageTarget,
} from "../../../../lib/connectionTargets";
import { AnnotationPassage } from "../AnnotationCard";
import { Loose, PageImage } from "../PassageForms/PassageSource";
import { Thumbnail } from "../Thumbnail";

const IMAGE_SIZE = 35;

function OptionIcon(props: { icon: IconType; size?: number }) {
  const Icon = props.icon;
  return (
    <ThemeIcon variant="light" color="gray" size={IMAGE_SIZE} radius="md">
      <Icon size={props.size ?? 18} />
    </ThemeIcon>
  );
}

/** One row of the search dropdown: an image or icon, a line, and a detail. */
export function OptionRow(props: {
  image?: ReactNode;
  icon: IconType;
  title: string;
  detail?: string;
}) {
  return (
    <Group gap="xs" wrap="nowrap">
      {props.image ?? <OptionIcon icon={props.icon} />}
      <Stack gap={0} flex={1} miw={0}>
        <Text fw={500} c="bright" fz="sm" lineClamp={1}>
          {props.title}
        </Text>
        {props.detail && (
          <Text c="gray" fz="xs" lineClamp={1}>
            {props.detail}
          </Text>
        )}
      </Stack>
    </Group>
  );
}

function PassageOption(props: { passage: PassageTarget }) {
  const icon = <OptionIcon icon={LuHighlighter} size={16} />;
  return (
    <Group gap="xs" wrap="nowrap">
      <Loose fallback={icon}>
        <PageImage
          url={props.passage.url}
          size={IMAGE_SIZE}
          fallback={icon}
        />
      </Loose>
      <Stack gap={0} flex={1} miw={0}>
        <AnnotationPassage quote={passageQuote(props.passage)} lineClamp={1} />
        <Group gap={4} wrap="nowrap" miw={0} c="gray">
          <LuHighlighter size={11} style={{ flexShrink: 0 }} />
          <Text c="gray" fz="xs" lineClamp={1}>
            Annotation on {domainFromUrl(props.passage.url)}
          </Text>
        </Group>
      </Stack>
    </Group>
  );
}

/** A link or annotation found by the search. */
export function CardOption(props: { target: ConnectionTarget }) {
  const target = props.target;
  if (target.passage) return <PassageOption passage={target.passage} />;
  return (
    <OptionRow
      icon={BiLink}
      image={
        <Thumbnail
          src={target.imageUrl}
          size={IMAGE_SIZE}
          fallback={<OptionIcon icon={BiLink} />}
        />
      }
      title={target.title || target.url}
      detail={domainFromUrl(target.url)}
    />
  );
}

/** A collection found by the search. */
export function CollectionOption(props: { collection: CollectionResult }) {
  const count = props.collection.cardCount;
  return (
    <OptionRow
      icon={BiCollection}
      title={props.collection.name}
      detail={`@${props.collection.authorHandle} · ${count} ${count === 1 ? "card" : "cards"}`}
    />
  );
}
