import type { IconType } from "react-icons";
import {
  BiCheckCircle,
  BiHelpCircle,
  BiLink,
  BiMessageSquareDetail,
  BiRightArrowAlt,
  BiXCircle,
} from "react-icons/bi";
import { BsPaperclip } from "react-icons/bs";
import { LuArrowLeftRight } from "react-icons/lu";
import { MdOutlinePsychologyAlt } from "react-icons/md";
import { TbBlockquote } from "react-icons/tb";
import type { ConnectionType } from "../../../../lib/connections";

/**
 * Label, icon and copy per connection type, mirroring the web app's
 * `features/connections/const/connectionTypes.ts`.
 */
export const CONNECTION_TYPE_CONFIG: Record<
  ConnectionType,
  {
    label: string;
    /** The same relationship, told from the other end. */
    inverse: string;
    icon: IconType;
    description: string;
    notePlaceholder: string;
  }
> = {
  RELATED: {
    label: "Relates to",
    inverse: "Relates to",
    icon: BiLink,
    description: "Generally connected or associated",
    notePlaceholder: "Describe how these are related...",
  },
  SUPPORTS: {
    label: "Supports",
    inverse: "Supported by",
    icon: BiCheckCircle,
    description: "Provides evidence or reasoning in favor",
    notePlaceholder: "Explain how this supports or provides evidence...",
  },
  OPPOSES: {
    label: "Opposes",
    inverse: "Opposed by",
    icon: BiXCircle,
    description: "Provides counter-evidence or reasoning against",
    notePlaceholder: "Describe the counter-argument or opposing view...",
  },
  ADDRESSES: {
    label: "Addresses",
    inverse: "Addressed by",
    icon: BiMessageSquareDetail,
    description: "Responds to or answers a question or topic",
    notePlaceholder: "Explain how this responds to or answers the topic...",
  },
  HELPFUL: {
    label: "Adds context to",
    inverse: "Gets context from",
    icon: BiHelpCircle,
    description: "Provides useful context or background",
    notePlaceholder: "Describe what context or background this provides...",
  },
  LEADS_TO: {
    label: "Leads to",
    inverse: "Found through",
    icon: BiRightArrowAlt,
    description: "Led me to discover this",
    notePlaceholder: "Explain how this link leads to the other",
  },
  EXPLAINER: {
    label: "Explains",
    inverse: "Explained by",
    icon: MdOutlinePsychologyAlt,
    description: "Explains or summarizes for a broader audience",
    notePlaceholder: "Describe how this explains or clarifies...",
  },
  SUPPLEMENT: {
    label: "Supplements",
    inverse: "Supplemented by",
    icon: BsPaperclip,
    description:
      "Accompanying resources (e.g. data, code, other supplemental material)",
    notePlaceholder: "Explain what additional information this adds...",
  },
  SAME_AS: {
    label: "Same as",
    inverse: "Same as",
    icon: LuArrowLeftRight,
    description: "The same thing in a different place (mirror, reupload, DOI)",
    notePlaceholder: "Note where this version differs, if at all...",
  },
  REFERENCES: {
    label: "References",
    inverse: "Referenced by",
    icon: TbBlockquote,
    description: "Cites or points to the other",
    notePlaceholder: "Describe what is referenced or cited...",
  },
};
