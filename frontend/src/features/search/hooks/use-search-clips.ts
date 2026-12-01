import { useState, useEffect, useMemo } from "react"
import type { Clip } from "@/features/clips/types"
import type { FilteredClips } from "@/features/search/types"
import { splitClips } from "@/features/search/split-clips"
import { SearchClips } from "../../../../bindings/Clipcat/app"

interface UseSearchClipsOptions {
    clips: { pinned: Clip[]; recent: Clip[] }
    searchQuery: string
    activeLabels: string[]
    showSensitive: boolean
}

export function useSearchClips({ clips, searchQuery, activeLabels, showSensitive }: UseSearchClipsOptions): FilteredClips {
    const query = searchQuery.trim()
    const [remote, setRemote] = useState<Clip[] | null>(null)

    useEffect(() => {
        if (!query) {
            setRemote(null)
            return
        }
        let cancelled = false
        SearchClips(query)
            .then((res) => { if (!cancelled) setRemote(res ?? []) })
            .catch(() => { if (!cancelled) setRemote([]) })
        return () => { cancelled = true }
    }, [query])

    const allClips = useMemo(() => [...clips.pinned, ...clips.recent], [clips.pinned, clips.recent])
    const local = useMemo(() => splitClips(allClips, activeLabels, showSensitive), [allClips, activeLabels, showSensitive])
    const remoteResult = useMemo(
        () => splitClips(remote ?? allClips, activeLabels, showSensitive),
        [remote, allClips, activeLabels, showSensitive]
    )

    return query ? remoteResult : local
}
