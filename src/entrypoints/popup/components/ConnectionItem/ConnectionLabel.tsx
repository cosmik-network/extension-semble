import { Badge } from "@mantine/core";
import { isConnectionType } from "../../../../lib/connections";
import { CONNECTION_TYPE_CONFIG } from "./connectionTypeConfig";

/** "LEADS_TO" -> "Leads to", for types this build doesn't know. */
function humanizeType(type: string): string {
  const words = type.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** How two things are connected, as the web app labels it. */
export function ConnectionLabel(props: { type?: string }) {
  const { type } = props;
  if (!type) return null;
  const config = isConnectionType(type)
    ? CONNECTION_TYPE_CONFIG[type]
    : undefined;
  const Icon = config?.icon;
  return (
    <Badge
      size="sm"
      variant="light"
      color="green"
      leftSection={Icon && <Icon />}
    >
      {config?.label ?? humanizeType(type)}
    </Badge>
  );
}
