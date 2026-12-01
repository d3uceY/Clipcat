import { useEffect, type RefObject } from "react"

const ROW_HEIGHT = 10 
const ROW_GAP = 16    

let batchRafId: number | null = null
const pendingElements = new Set<HTMLElement>()

function scheduleBatchUpdate(el: HTMLElement): void {
    pendingElements.add(el)
    if (batchRafId !== null) return
    batchRafId = requestAnimationFrame(() => {
        batchRafId = null
        const measurements: [HTMLElement, number][] = []
        for (const el of pendingElements) {
            measurements.push([el, el.getBoundingClientRect().height])
        }
        pendingElements.clear()
        for (const [el, height] of measurements) {
            const rowSpan = Math.ceil((height + ROW_GAP) / (ROW_HEIGHT + ROW_GAP))
            el.style.setProperty('--row-span', String(rowSpan))
        }
    })
}

let initialTimerId: ReturnType<typeof setTimeout> | null = null
const initialQueue: HTMLElement[] = []

function queueInitialMeasure(el: HTMLElement): void {
    initialQueue.push(el)
    if (initialTimerId !== null) return
    initialTimerId = setTimeout(() => {
        initialTimerId = null
        const batch = initialQueue.splice(0)
        for (const el of batch) scheduleBatchUpdate(el)
    }, 25)
}

const sharedObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
        scheduleBatchUpdate(entry.target as HTMLElement)
    }
})

export function useCardRowSpan(ref: RefObject<HTMLElement | null>, isMiniClip: boolean, enabled = true): void {
    useEffect(() => {
        if (!enabled) return
        const el = ref.current
        if (!el) return

        sharedObserver.observe(el)
        queueInitialMeasure(el)

        return () => {
            sharedObserver.unobserve(el)
            pendingElements.delete(el)
            const idx = initialQueue.indexOf(el)
            if (idx !== -1) initialQueue.splice(idx, 1)
        }
    }, [isMiniClip, enabled]) 
}
