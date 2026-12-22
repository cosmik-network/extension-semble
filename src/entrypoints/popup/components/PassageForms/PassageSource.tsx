import {
  Anchor,
  Card,
  CloseButton,
  Group,
  Image,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { type ReactNode, Suspense, useState } from "react";
import { LuHighlighter } from "react-icons/lu";
import { domainFromUrl } from "../../../../lib/activeTab";
import {
  passageQuote,
  type AnnotationPassage as Passage,
} from "../../../../lib/annotations";
import { useUrlMetadata } from "../../../../lib/queries";
import { AnnotationPassage } from "../AnnotationCard";
import { ErrorBoundary } from "../ErrorBoundary";

/** An image in a small framed square, or the fallback once it fails. */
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

/** The page's social image, or the fallback when it has none. */
export function PageImage(props: {
  url: string;
  size?: number;
  fallback?: ReactNode;
}) {
  return (
    <Thumbnail
      src={useUrlMetadata(props.url).data.imageUrl}
      size={props.size ?? 45}
      fallback={props.fallback}
    />
  );
}

function PageTitle(props: { url: string }) {
  const title = useUrlMetadata(props.url).data.title;
  if (!title) return null;
  return (
    <Text fz="sm" fw={500} c="bright" truncate>
      {title}
    </Text>
  );
}

/** Metadata loads on its own: a failure just leaves it out. */
export function Loose(props: { children: ReactNode; fallback: ReactNode }) {
  return (
    <ErrorBoundary fallback={props.fallback}>
      <Suspense fallback={props.fallback}>{props.children}</Suspense>
    </ErrorBoundary>
  );
}

function DomainLink(props: { url: string; className?: string }) {
  return (
    <Anchor
      href={props.url}
      target="_blank"
      rel="noopener noreferrer"
      c="gray"
      inherit
      className={props.className}
    >
      {domainFromUrl(props.url)}
    </Anchor>
  );
}

/** The page a passage is on: its image, title and domain. */
export function PageSource(props: {
  url: string;
  /** For the domain's link, e.g. to raise it over a link covering a card. */
  linkClassName?: string;
}) {
  return (
    <Group gap="xs" wrap="nowrap" miw={0}>
      <Loose fallback={<Skeleton w={45} h={45} radius="md" />}>
        <PageImage url={props.url} />
      </Loose>
      <Stack gap={0} miw={0}>
        <Loose fallback={<Skeleton h={14} w={160} my={3} />}>
          <PageTitle url={props.url} />
        </Loose>
        <Text fz="sm" c="gray" lineClamp={1}>
          <DomainLink url={props.url} className={props.linkClassName} />
        </Text>
      </Stack>
    </Group>
  );
}

/**
 * What a save is for, as in the web app's save-annotation modal: the passage,
 * then the page it's on.
 */
export function SaveSource(props: { passage: Passage }) {
  return (
    <Card withBorder radius="lg" p="xs">
      <Stack gap="xs">
        <AnnotationPassage quote={passageQuote(props.passage)} lineClamp={2} />
        <PageSource url={props.passage.url} />
      </Stack>
    </Card>
  );
}

/**
 * The passage filling a connection slot, as in the web app's connection
 * drawer: the page's image, the quote on one line, and where it's from.
 */
export function ConnectSource(props: {
  passage: Pick<Passage, "url" | "selectors">;
  /** Offers a button taking it out of the slot. */
  onRemove?: () => void;
}) {
  const url = props.passage.url;
  const icon = (
    <ThemeIcon variant="light" color="gray" size={45} radius="md">
      <LuHighlighter size={18} />
    </ThemeIcon>
  );
  return (
    <Card withBorder radius="lg" p="xs">
      <Group gap="xs" wrap="nowrap">
        <Loose fallback={icon}>
          <PageImage url={url} fallback={icon} />
        </Loose>
        <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
          <AnnotationPassage
            quote={passageQuote(props.passage)}
            lineClamp={1}
          />
          <Group gap={5} wrap="nowrap" miw={0} c="gray">
            <LuHighlighter size={12} style={{ flexShrink: 0 }} />
            <Text span c="gray" fz="sm" lineClamp={1}>
              Annotation on <DomainLink url={url} />
            </Text>
          </Group>
        </Stack>
        {props.onRemove && (
          <CloseButton
            radius="xl"
            aria-label="Remove annotation"
            onClick={props.onRemove}
          />
        )}
      </Group>
    </Card>
  );
}
