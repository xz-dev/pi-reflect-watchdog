import type { Component } from "@earendil-works/pi-tui";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";
import {
	formatCompactWidgetText,
	formatWidgetText,
	type WidgetState,
	type WidgetTheme,
} from "./widget-state.js";

export { formatDuration } from "./duration.js";
export {
	formatCompactWidgetText,
	formatWidgetText,
	WIDGET_KEY,
	WIDGET_PLACEMENT,
	type WidgetState,
	type WidgetTheme,
} from "./widget-state.js";

export function createWatchdogWidget(
	theme: WidgetTheme,
	state: () => WidgetState,
): Component {
	return {
		render(width: number): string[] {
			const current = state();
			const full = formatWidgetText(current);
			const compact = formatCompactWidgetText(current);
			const text = truncateToWidth(
				visibleWidth(full) <= width ? full : compact,
				Math.max(0, width),
				current.progress === undefined ? "..." : "",
			);
			try {
				return [
					current.progress === undefined
						? theme.fg("dim", text)
						: theme.bg("toolPendingBg", theme.fg("accent", text)),
				];
			} catch {
				return [text];
			}
		},
		invalidate(): void {},
	};
}
