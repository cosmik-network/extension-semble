import { Switch } from "@mantine/core";
import { selectionToolbarStore } from "../../../../lib/annotationSettings";
import { useStoredValue } from "../../../../lib/hooks";

/** Whether selecting text on a page shows the Annotate button. */
export function AnnotationSettings() {
  const [showToolbar, setShowToolbar] = useStoredValue(
    selectionToolbarStore,
    true,
  );

  return (
    <Switch
      labelPosition="left"
      label="Show when you select text"
      description="You can also right-click a selection and choose Annotate selection."
      checked={showToolbar}
      onChange={(e) => setShowToolbar(e.currentTarget.checked)}
      styles={{ body: { justifyContent: "space-between" } }}
    />
  );
}
