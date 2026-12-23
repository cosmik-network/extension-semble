import type { IconType } from "react-icons";
import { AiOutlineFileSearch } from "react-icons/ai";
import { GrArticle } from "react-icons/gr";
import { IoMdBook, IoMdLink } from "react-icons/io";
import { MdOutlineEvent, MdOutlinePeopleAlt } from "react-icons/md";
import { PiFileAudio, PiFileVideo } from "react-icons/pi";
import { RiInstallLine } from "react-icons/ri";
import type { UrlType } from "../../../../lib/library";

/** The web app's icon for each content type. */
export const URL_TYPE_ICONS: Record<UrlType, IconType> = {
  article: GrArticle,
  link: IoMdLink,
  book: IoMdBook,
  research: AiOutlineFileSearch,
  audio: PiFileAudio,
  video: PiFileVideo,
  social: MdOutlinePeopleAlt,
  event: MdOutlineEvent,
  software: RiInstallLine,
};
