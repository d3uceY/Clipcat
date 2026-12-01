import type { Clip } from "@/features/clips/types"
import type { FilteredClips } from "@/features/search/types"

export function splitClips(list: Clip[], activeLabels: string[], showSensitive: boolean): FilteredClips {
    const result: FilteredClips = { pinned: [], recent: [], hiddenCount: 0 }
    for (const c of list) {
        if (activeLabels.length > 0 && !activeLabels.includes(c.label || "")) continue
        if (c.isHidden) result.hiddenCount++
        if (c.isHidden !== showSensitive) continue
        if (c.isPinned) result.pinned.push(c)
        else result.recent.push(c)
    }
    return result
}
