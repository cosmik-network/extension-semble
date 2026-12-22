import { useEffect, useId, useRef, useState } from "react";
import {
  Box,
  Button,
  Card,
  Combobox,
  type ComboboxProps,
  Group,
  Input,
  Loader,
  ScrollArea,
  Text,
  useCombobox,
  VisuallyHidden,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { BiLink, BiPlus } from "react-icons/bi";
import type {
  ConnectionTarget,
  SearchScope,
  TargetCardType,
} from "../../../../lib/connectionTargets";
import { describeError } from "../../../../lib/errors";
import { useCreateTargetCollection } from "../../../../lib/mutations";
import {
  useTargetCardSearch,
  useTargetCollectionSearch,
} from "../../../../lib/queries";
import { useScrollFade } from "../../hooks/useScrollFade";
import { ConnectSource } from "../PassageForms/PassageSource";
import classes from "./ConnectionComposer.module.css";
import { FilterMenu, type FilterOption } from "./FilterMenu";
import { PickedPageRow } from "./PageRow";
import { CardOption, CollectionOption, OptionRow } from "./TargetOption";
import { linkKey, toLink } from "./typedLink";

type SearchKind = "cards" | "collections";

const KINDS: FilterOption<SearchKind>[] = [
  { value: "cards", label: "Cards" },
  { value: "collections", label: "Collections" },
];

const CARD_TYPES: FilterOption<TargetCardType>[] = [
  { value: "ALL", label: "All" },
  { value: "URL", label: "Links" },
  { value: "ANNOTATION", label: "Annotations" },
];

const SCOPES: FilterOption<SearchScope>[] = [
  { value: "mine", label: "Mine" },
  { value: "everyone", label: "Everyone" },
];

const NOUNS: Record<TargetCardType | "collections", [string, string]> = {
  ALL: ["card", "cards"],
  URL: ["link", "links"],
  ANNOTATION: ["annotation", "annotations"],
  collections: ["collection", "collections"],
};

// Option values. The prefixes keep a card's id from reading as another kind's
const TYPED_LINK = "typed-link";
const CREATE_COLLECTION = "create-collection";
const CARD_PREFIX = "card:";
const COLLECTION_PREFIX = "collection:";

const VIEWPORT_MARGIN = 8;
/** How close to the end of the list the next page starts loading. */
const LOAD_MORE_DISTANCE = 120;
/** About two rows, so a cramped list still shows something to scroll. */
const MIN_LIST_HEIGHT = 96;

// Opens on whichever side of the field has more room, and the results shrink
// to the space left there, so nothing runs off screen
const DROPDOWN_MIDDLEWARES: ComboboxProps["middlewares"] = {
  flip: { padding: VIEWPORT_MARGIN },
  shift: true,
  size: {
    padding: VIEWPORT_MARGIN,
    apply: ({ availableHeight, elements }) => {
      const filters = elements.floating.querySelector<HTMLElement>(
        `.${classes.filters}`,
      );
      // The filters, the list's padding and the dropdown's border
      const chrome = (filters?.offsetHeight ?? 0) + 10;
      elements.floating.style.setProperty(
        "--target-list-max",
        `${Math.max(availableHeight - chrome, MIN_LIST_HEIGHT)}px`,
      );
    },
  },
};

interface Props {
  /** Which end this is, for screen readers: "From" or "To". */
  label: string;
  selected: ConnectionTarget | undefined;
  onSelect: (target: ConnectionTarget | undefined) => void;
}

/**
 * Picks the other end of a connection, like the web app's UrlSearchInput: one
 * field that takes a pasted link or searches cards and collections, yours or
 * everyone's, starting from your recent ones. What's picked replaces the
 * field, with a button to take it out again.
 */
export function TargetPicker(props: Props) {
  const { selected } = props;
  if (selected?.passage) {
    return (
      <ConnectSource
        passage={selected.passage}
        onRemove={() => props.onSelect(undefined)}
      />
    );
  }
  if (selected) {
    return (
      <PickedPageRow
        key={selected.url}
        url={selected.url}
        title={selected.title}
        imageUrl={selected.imageUrl}
        onRemove={() => props.onSelect(undefined)}
      />
    );
  }
  return <TargetSearch label={props.label} onSelect={props.onSelect} />;
}

function TargetSearch(props: {
  label: string;
  onSelect: (target: ConnectionTarget) => void;
}) {
  const id = useId();
  const combobox = useCombobox({
    onDropdownClose: () => combobox.resetSelectedOption(),
  });
  const isOpen = combobox.dropdownOpened;
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { viewportRef, setViewport, maskImage, updateFade } = useScrollFade();

  const [input, setInput] = useState("");
  const [query] = useDebouncedValue(input.trim(), 200);
  const [kind, setKind] = useState<SearchKind>("cards");
  const [cardType, setCardType] = useState<TargetCardType>("ALL");
  const [scope, setScope] = useState<SearchScope>("mine");

  const isCards = kind === "cards";
  const cardSearch = useTargetCardSearch({
    scope,
    query,
    cardType,
    enabled: isOpen && isCards,
  });
  const collectionSearch = useTargetCollectionSearch({
    scope,
    query,
    enabled: isOpen && !isCards,
  });
  const active = isCards ? cardSearch : collectionSearch;
  const cards = isCards ? cardSearch.results : [];
  const collections = isCards ? [] : collectionSearch.results;
  const count = cards.length + collections.length;
  const nouns = NOUNS[isCards ? cardType : "collections"];

  const typedLink = toLink(input);
  const matchIndex = typedLink
    ? cards.findIndex(
        ({ target }) =>
          !target.passage && linkKey(target.url) === linkKey(typedLink),
      )
    : -1;
  // A link no result is for can still be added as it is
  const linkToAdd = matchIndex === -1 ? typedLink : undefined;

  const createCollection = useCreateTargetCollection();
  // Nothing else can be picked or typed meanwhile: the new collection fills
  // the slot once it's there
  const isCreating = createCollection.isPending;
  const newName = input.trim();
  // New collections are your own, so they're only offered among those
  // A bare domain could be a name with a dot in it, like node.js
  const canCreate =
    !isCards &&
    scope === "mine" &&
    !!newName &&
    !(typedLink && newName.includes("/"));

  const loadMoreNearEnd = () => {
    const el = viewportRef.current;
    // A failed page waits for Retry rather than looping
    if (
      !el ||
      !active.hasNextPage ||
      active.isFetching ||
      active.isFetchNextPageError
    ) {
      return;
    }
    const remaining = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (remaining < LOAD_MORE_DISTANCE) void active.fetchNextPage();
  };

  // A page that doesn't fill the list can't be scrolled to load the next
  useEffect(() => {
    if (isOpen) loadMoreNearEnd();
  });

  // Appended pages keep the selection, so only the first result counts
  const resultsHead = [
    kind,
    cardType,
    scope,
    query,
    cards[0]?.id,
    collections[0]?.id,
    !!linkToAdd,
  ].join(" ");

  // The selection is by position, so it starts over whenever rows may have
  // moved: unselected, so arrow down begins at the top. With a link typed, its
  // own row is selected so Enter takes it. Closing clears the selection, so
  // reopening picks it again
  useEffect(() => {
    if (!isOpen) return;
    if (typedLink) combobox.selectOption(Math.max(matchIndex, 0));
    else combobox.resetSelectedOption();
  }, [isOpen, resultsHead, input, typedLink, matchIndex]);

  const whose = scope === "mine" ? "your library" : "Semble";
  const noMatch = isCards
    ? scope === "mine"
      ? `No ${nouns[1]} in your library match`
      : `No ${nouns[1]} on Semble match`
    : scope === "mine"
      ? "None of your collections match"
      : "No collections on Semble match";

  function emptyMessage(): string | undefined {
    if (active.isError) {
      return (
        describeError(active.error) ??
        `Couldn't search ${whose}. Please try again.`
      );
    }
    // Everyone's aren't listed until there's something to look for
    if (scope === "everyone" && !query) {
      return "Paste a link or search all of Semble";
    }
    if (active.isPending) return "Searching…";
    // The create row stands in for no matches
    if (query) return canCreate ? undefined : noMatch;
    return "Paste a link or search your library";
  }

  // What a screen reader hears as results land; quiet until there's a query
  function statusMessage(): string {
    if (!isOpen || !query) return "";
    const found =
      count === 0
        ? (emptyMessage() ?? noMatch)
        : `${count} ${nouns[count === 1 ? 0 : 1]}${active.isFetchNextPageError ? ". Couldn't load more" : ""}`;
    return linkToAdd ? `${found}. Add this link is selected` : found;
  }

  async function handleCreate() {
    try {
      const collection = await createCollection.mutateAsync({
        name: newName,
        accessType: "CLOSED",
      });
      props.onSelect({ url: collection.url, title: collection.name });
    } catch {
      // Surfaced via createCollection.error
    }
  }

  function handleSubmit(value: string) {
    if (isCreating) return;
    if (value === CREATE_COLLECTION) {
      void handleCreate();
      return;
    }
    if (value === TYPED_LINK) {
      if (linkToAdd) props.onSelect({ url: linkToAdd });
      return;
    }
    const card = cards.find(({ id }) => value === CARD_PREFIX + id);
    if (card) {
      props.onSelect(card.target);
      return;
    }
    const collection = collections.find(
      ({ id }) => value === COLLECTION_PREFIX + id,
    );
    if (collection) {
      props.onSelect({ url: collection.url, title: collection.name });
    }
  }

  function changeInput(value: string) {
    setInput(value);
    createCollection.reset();
    combobox.openDropdown();
  }

  // Focus can move between the field and the filters without closing
  function handleBlur(event: React.FocusEvent) {
    const next = event.relatedTarget;
    if (next === inputRef.current) return;
    if (dropdownRef.current?.contains(next)) return;
    combobox.closeDropdown();
  }

  // The dropdown sits in a portal outside the drawer's focus trap, so Tab is
  // walked by hand: the field, each filter, then back to the field, closed
  const filterControls = () =>
    Array.from(
      dropdownRef.current?.querySelectorAll<HTMLElement>(
        "[data-filter-control]",
      ) ?? [],
    );

  function handleInputKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "Tab" || event.shiftKey || !isOpen) return;
    event.preventDefault();
    filterControls()[0]?.focus();
  }

  function handleFiltersKeyDown(event: React.KeyboardEvent) {
    // An open menu handles its own keys
    if ((event.target as HTMLElement).closest('[role="menu"]')) return;
    if (event.key === "Escape") {
      // Focus first: focusing the field opens the dropdown
      inputRef.current?.focus();
      combobox.closeDropdown();
      return;
    }
    if (event.key !== "Tab") return;
    event.preventDefault();
    // Keeps the drawer's focus trap from handling it too
    event.stopPropagation();
    const controls = filterControls();
    const index = controls.indexOf(event.target as HTMLElement);
    const next = controls[index + (event.shiftKey ? -1 : 1)];
    if (next) {
      next.focus();
      return;
    }
    inputRef.current?.focus();
    // Past the last filter, the next Tab leaves the field
    if (!event.shiftKey) combobox.closeDropdown();
  }

  // The list shows its own spinner for a further page
  const isSearching = active.isFetching && !active.isFetchingNextPage;
  const message = emptyMessage();
  const createError = createCollection.error
    ? (describeError(createCollection.error) ??
      "Reconnect Semble from the extension to create it.")
    : undefined;

  return (
    <>
      <Combobox
        // Escape in a filter menu closes only the menu; the field and the
        // filters close the dropdown themselves. Combobox passes this on to
        // its Popover but leaves it out of its props type.
        {...({ closeOnEscape: false } as ComboboxProps)}
        shadow="sm"
        radius="lg"
        store={combobox}
        middlewares={DROPDOWN_MIDDLEWARES}
        position="bottom-start"
        onOptionSubmit={handleSubmit}
        classNames={{ option: classes.option }}
      >
        {/* The dropdown lines up with the card the field sits in, while the
            field still drives it */}
        <Combobox.DropdownTarget>
          <Card withBorder radius="lg" p="xs">
            <VisuallyHidden>
              <label htmlFor={id}>{props.label}</label>
            </VisuallyHidden>
            <Combobox.EventsTarget>
              <Input
                id={id}
                ref={inputRef}
                variant="unstyled"
                size="md"
                py={2.5}
                placeholder="Search or paste a link"
                value={input}
                readOnly={isCreating}
                onChange={(e) => changeInput(e.currentTarget.value)}
                onFocus={() => combobox.openDropdown()}
                onBlur={handleBlur}
                onKeyDown={handleInputKeyDown}
                rightSectionPointerEvents="auto"
                // Room for the spinner beside the clear button
                rightSectionWidth={
                  isSearching && input && !isCreating ? 56 : undefined
                }
                rightSection={
                  isSearching || input ? (
                    <Group gap={4} wrap="nowrap">
                      {isSearching && <Loader size="xs" />}
                      {input && !isCreating && (
                        <Input.ClearButton
                          aria-label="Clear search"
                          // Keeps focus in the field, so the list stays open
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            changeInput("");
                            inputRef.current?.focus();
                          }}
                        />
                      )}
                    </Group>
                  ) : undefined
                }
              />
            </Combobox.EventsTarget>
          </Card>
        </Combobox.DropdownTarget>

        <Combobox.Dropdown
          ref={dropdownRef}
          p={0}
          // Pressing anywhere in it, such as a filter label or the scrollbar,
          // would blur the field and close it
          onMouseDown={(e) => e.preventDefault()}
        >
          <Combobox.Options className={classes.options}>
            <ScrollArea.Autosize
              type="scroll"
              mah={{
                base: "min(180px, var(--target-list-max, 180px))",
                xs: "min(320px, var(--target-list-max, 320px))",
              }}
              offsetScrollbars="present"
              overscrollBehavior="contain"
              viewportRef={setViewport}
              onScrollPositionChange={() => {
                updateFade();
                loadMoreNearEnd();
              }}
              classNames={{ viewport: classes.list }}
              styles={{
                viewport: maskImage
                  ? { maskImage, WebkitMaskImage: maskImage }
                  : undefined,
              }}
            >
              {linkToAdd && (
                <Combobox.Option value={TYPED_LINK}>
                  <OptionRow
                    icon={BiLink}
                    title="Add this link"
                    detail={linkToAdd}
                  />
                </Combobox.Option>
              )}
              {canCreate && (
                <Combobox.Option
                  value={CREATE_COLLECTION}
                  aria-busy={isCreating}
                >
                  <OptionRow
                    icon={BiPlus}
                    title={
                      isCreating
                        ? `Creating “${newName}”…`
                        : `Create new collection “${newName}”`
                    }
                  />
                </Combobox.Option>
              )}
              {createError && (
                <Text fz="xs" c="red" px={5} py={4} role="alert">
                  {createError}
                </Text>
              )}
              {cards.map((card) => (
                <Combobox.Option key={card.id} value={CARD_PREFIX + card.id}>
                  <CardOption target={card.target} />
                </Combobox.Option>
              ))}
              {collections.map((collection) => (
                <Combobox.Option
                  key={collection.id}
                  value={COLLECTION_PREFIX + collection.id}
                >
                  <CollectionOption collection={collection} />
                </Combobox.Option>
              ))}
              {active.isFetchNextPageError && (
                <Group justify="center" gap={4} py="xs">
                  <Text fz="xs" c="dimmed">
                    Couldn't load more
                  </Text>
                  <Button
                    variant="subtle"
                    color="gray"
                    size="compact-xs"
                    onClick={() => void active.fetchNextPage()}
                  >
                    Retry
                  </Button>
                </Group>
              )}
              {active.isFetchingNextPage && (
                <Group justify="center" py="xs">
                  <Loader size="xs" color="gray" />
                </Group>
              )}
              {!linkToAdd && count === 0 && message && (
                <Combobox.Empty>{message}</Combobox.Empty>
              )}
            </ScrollArea.Autosize>
          </Combobox.Options>

          {/* Below the results, so they start right under the field */}
          <Box
            className={classes.filters}
            p="xs"
            // Back to the field after a pointer click; keyboard picks, with
            // no detail, keep focus where it is
            onClick={(e) => {
              if (e.detail > 0) inputRef.current?.focus();
            }}
            onBlur={handleBlur}
            onKeyDown={handleFiltersKeyDown}
          >
            <Group gap="xs" justify="space-between">
              <Group gap={6} wrap="nowrap">
                <FilterMenu
                  label="Search for"
                  value={kind}
                  options={KINDS}
                  disabled={isCreating}
                  onChange={setKind}
                />
                {isCards && (
                  <FilterMenu
                    label="Card type"
                    value={cardType}
                    options={CARD_TYPES}
                    disabled={isCreating}
                    onChange={setCardType}
                  />
                )}
              </Group>
              <FilterMenu
                label="Search in"
                value={scope}
                options={SCOPES}
                disabled={isCreating}
                onChange={setScope}
              />
            </Group>
          </Box>
        </Combobox.Dropdown>
      </Combobox>
      <VisuallyHidden role="status">{statusMessage()}</VisuallyHidden>
    </>
  );
}
