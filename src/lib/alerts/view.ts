/** A rule as the screen and the API show it: its channel ids read out of their JSON. */
export function ruleView<T extends { channelIdsJson: string }>({ channelIdsJson, ...rule }: T) {
  let channelIds: string[] = [];
  try {
    const parsed: unknown = JSON.parse(channelIdsJson);
    if (Array.isArray(parsed)) channelIds = parsed.filter((id) => typeof id === "string");
  } catch {
    // A rule with unreadable channels still fires in the app.
  }
  return { ...rule, channelIds };
}
