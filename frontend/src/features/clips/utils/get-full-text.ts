import { GetClipContent } from "../../../../bindings/Clipcat/app"
import { clipId } from "@/features/clips/utils/clip-id"

export const getFullText = async (id: string): Promise<string | null> => {
    try {
        return await GetClipContent(clipId(id))
    } catch {
        return null
    }
}
