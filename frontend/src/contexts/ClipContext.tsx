import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import type { ReactNode } from "react";
import {
  GetClips,
  AddClip,
  MakeMiniClip,
  IsMiniClip,
  IsStartupEnabled,
  EnableStartup,
  DisableStartup,
  IsPaused,
  PauseCapture,
  ResumeCapture,
  GetIgnoreList,
  AddIgnoreEntry,
  RemoveIgnoreEntry,
  GetQuickPaste,
  SetQuickPaste,
  RenameClip,
  GetAutoHideSensitive,
  SetAutoHideSensitive,
  UnhideClip,
  HideClip,
  GetAlwaysOnTop,
  SetAlwaysOnTop,
  GetCursorSnap,
  SetCursorSnap,
} from "../../bindings/Clipcat/app";
import { Events } from "@wailsio/runtime";
import { playSound } from "../utils/play-sound"
import { clipId } from "@/features/clips/utils/clip-id"
import type { Clip } from "../features/clips/types"

interface ClipContextType {
  clips: { pinned: Clip[]; recent: Clip[] };
  clipsLoaded: boolean;
  getClips: () => Promise<void>;
  addClip: (content: string, pinned: boolean) => Promise<void>;
  renameClip: (id: string, label: string) => Promise<void>;
  distinctLabels: string[];
  activeLabels: string[];
  toggleLabelFilter: (label: string) => void;
  clearLabelFilters: () => void;
  autoHideSensitive: boolean;
  toggleAutoHideSensitive: () => Promise<void>;
  unhideClip: (id: string) => Promise<void>;
  hideClip: (id: string) => Promise<void>;
  soundOn: boolean;
  toggleSound: () => void;
  hideContent: boolean;
  toggleMiniClip: () => Promise<void>;
  isMiniClip: boolean;
  isStartup: boolean;
  toggleStartup: () => Promise<void>;
  toggleHideContent: () => void;
  isPaused: boolean;
  togglePause: () => Promise<void>;
  ignoreList: string[];
  addIgnoreEntry: (name: string) => Promise<void>;
  removeIgnoreEntry: (name: string) => Promise<void>;
  isQuickPaste: boolean;
  toggleQuickPaste: () => Promise<void>;
  showQuickPasteConfirm: boolean;
  requestQuickPaste: () => void;
  cancelQuickPaste: () => void;
  confirmQuickPaste: () => Promise<void>;
  isAlwaysOnTop: boolean;
  toggleAlwaysOnTop: () => Promise<void>;
  isCursorSnap: boolean;
  toggleCursorSnap: () => Promise<void>;
}

const ClipContext = createContext<ClipContextType | undefined>(undefined);

export function ClipProvider({ children }: { children: ReactNode }) {
  const [clips, setClips] = useState<{ pinned: Clip[]; recent: Clip[] }>({
    pinned: [],
    recent: [],
  });
  const [soundOn, setSoundOn] = useState<boolean>(
    localStorage.getItem("soundOn") !== "false",
  );
  const [hideContent, setHideContent] = useState<boolean>(
    localStorage.getItem("hideContent") === "true" || false,
  );
  const [isMiniClip, setIsMiniClip] = useState(false);
  const [isStartup, setIsStartup] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [ignoreList, setIgnoreList] = useState<string[]>([]);
  const [isQuickPaste, setIsQuickPaste] = useState(false);
  const [showQuickPasteConfirm, setShowQuickPasteConfirm] = useState(false);
  const [clipsLoaded, setClipsLoaded] = useState(false);
  const [autoHideSensitive, setAutoHideSensitive] = useState(true);
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(false);
  const [isCursorSnap, setIsCursorSnap] = useState(true);

  const distinctLabels = useMemo(() => {
    const set = new Set<string>();
    for (const c of clips.pinned) { if (c.label) set.add(c.label); }
    for (const c of clips.recent) { if (c.label) set.add(c.label); }
    return Array.from(set).sort();
  }, [clips]);

  const [activeLabels, setActiveLabels] = useState<string[]>([]);

  useEffect(() => {
    setActiveLabels(prev => {
      const next = prev.filter(l => distinctLabels.includes(l));
      return next.length === prev.length ? prev : next;
    });
  }, [distinctLabels]);

  const toggleLabelFilter = useCallback((label: string) => {
    setActiveLabels(prev =>
      prev.includes(label) ? prev.filter(l => l !== label) : [...prev, label]
    );
  }, []);

  const clearLabelFilters = useCallback(() => setActiveLabels([]), []);

  const toggleQuickPaste = async () => {
    const next = !isQuickPaste;
    await SetQuickPaste(next);
    setIsQuickPaste(next);
    if (next && isAlwaysOnTop) {
      await SetAlwaysOnTop(false);
      setIsAlwaysOnTop(false);
    }
  };

  const requestQuickPaste = useCallback(async () => {
    if (isQuickPaste) {
      await toggleQuickPaste();
      if (isMiniClip) await toggleMiniClip();
    } else {
      setShowQuickPasteConfirm(true);
    }
  }, [isQuickPaste, isMiniClip]);

  const cancelQuickPaste = useCallback(() => {
    setShowQuickPasteConfirm(false);
  }, []);

  const confirmQuickPaste = useCallback(async () => {
    setShowQuickPasteConfirm(false);
    playSound('/sounds/switch-off.mp3', soundOn, 1);
    await SetQuickPaste(true);
    setIsQuickPaste(true);
    if (isAlwaysOnTop) {
      await SetAlwaysOnTop(false);
      setIsAlwaysOnTop(false);
    }
    if (!isMiniClip) {
      await MakeMiniClip(true);
      setIsMiniClip(true);
    }
  }, [isAlwaysOnTop, isMiniClip, soundOn]);

  const toggleAlwaysOnTop = async () => {
    const next = !isAlwaysOnTop;
    await SetAlwaysOnTop(next);
    setIsAlwaysOnTop(next);
  };

  const toggleCursorSnap = async () => {
    const next = !isCursorSnap;
    await SetCursorSnap(next);
    setIsCursorSnap(next);
  };

  const togglePause = async () => {
    if (isPaused) {
      await ResumeCapture();
      setIsPaused(false);
    } else {
      await PauseCapture();
      setIsPaused(true);
    }
  };

  const loadIgnoreList = async () => {
    const list = await GetIgnoreList();
    setIgnoreList(list ?? []);
  };

  const addToIgnoreList = async (name: string) => {
    await AddIgnoreEntry(name);
    await loadIgnoreList();
  };

  const removeFromIgnoreList = async (name: string) => {
    await RemoveIgnoreEntry(name);
    await loadIgnoreList();
  };

  const checkStartup = async () => {
    await IsStartupEnabled().then((res) => {
      setIsStartup(res);
    });
  };

  const toggleStartup = async () => {
    if (isStartup) {
      await DisableStartup().then(() => {
        setIsStartup(false);
      });
    } else {
      await EnableStartup().then(() => {
        setIsStartup(true);
      });
    }
  };

  const toggleMiniClip = useCallback(async () => {
    const turningOff = isMiniClip;
    await MakeMiniClip(!isMiniClip).then(() => {
      setIsMiniClip((prev) => !prev);
    });

    await IsMiniClip().then((res) => {
      setIsMiniClip(res);
    });

    if (!turningOff) {
      await SetAlwaysOnTop(true);
      setIsAlwaysOnTop(true);
    } else {
      await SetAlwaysOnTop(false);
      setIsAlwaysOnTop(false);
    }

    if (turningOff && isQuickPaste) {
      await SetQuickPaste(false);
      setIsQuickPaste(false);
    }
  }, [isMiniClip, isQuickPaste]);


  const getClips = async () => {
    return GetClips().then((data) => {
      if (data != null) {
        const pinned = data.filter((clip) => clip.isPinned);
        const recent = data.filter((clip) => !clip.isPinned);
        setClips({ pinned, recent });
      } else {
        setClips({ pinned: [], recent: [] });
      }
      setClipsLoaded(true);
    });
  };

  const addClip = async (content: string, pinned: boolean) => {
    await AddClip(content, pinned);
  };

  const renameClip = async (id: string, label: string) => {
    await RenameClip(clipId(id), label);
    setClips((prev) => {
      const update = (clips: Clip[]) =>
        clips.map((c) =>
          c.id === id ? { ...c, label } : c
        );
      return { pinned: update(prev.pinned), recent: update(prev.recent) };
    });
  };

  const toggleAutoHideSensitive = async () => {
    const next = !autoHideSensitive;
    await SetAutoHideSensitive(next);
    setAutoHideSensitive(next);
  };

  const unhideClip = async (id: string) => {
    await UnhideClip(clipId(id));
    setClips((prev) => {
      const update = (clips: Clip[]) =>
        clips.map((c) => c.id === id ? { ...c, isHidden: false } : c);
      return { pinned: update(prev.pinned), recent: update(prev.recent) };
    });
  };

  const hideClip = async (id: string) => {
    await HideClip(clipId(id));
    setClips((prev) => {
      const update = (clips: Clip[]) =>
        clips.map((c) => c.id === id ? { ...c, isHidden: true } : c);
      return { pinned: update(prev.pinned), recent: update(prev.recent) };
    });
  };

  const toggleHideContent = useCallback(() => {
    setHideContent((prev) => {
      localStorage.setItem("hideContent", (!prev).toString());
      return !prev;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      localStorage.setItem("soundOn", (!prev).toString());
      return !prev;
    });
  }, []);

  useEffect(() => {
    checkStartup();
    getClips();
    IsPaused().then(setIsPaused);
    loadIgnoreList();
    GetQuickPaste()
      .then((v) => setIsQuickPaste(v ?? false))
      .catch(() => {});
    GetAutoHideSensitive()
      .then((v) => setAutoHideSensitive(v ?? true))
      .catch(() => {});
    GetAlwaysOnTop()
      .then((v) => setIsAlwaysOnTop(v ?? false))
      .catch(() => {});
    GetCursorSnap()
      .then((v) => setIsCursorSnap(v ?? true))
      .catch(() => {});
    IsMiniClip()
      .then((v) => setIsMiniClip(v ?? false))
      .catch(() => {});

    const offAdded = Events.On("clip:added", (e) => {
      const clip: Clip = e.data;
      setClips((prev) => {
        if (clip.isPinned) {
          return { ...prev, pinned: [clip, ...prev.pinned] };
        }
        return { ...prev, recent: [clip, ...prev.recent] };
      });
    });

    const offDeleted = Events.On("clip:deleted", (e) => {
      const id: string = e.data;
      setClips((prev) => ({
        pinned: prev.pinned.filter((c) => c.id !== id),
        recent: prev.recent.filter((c) => c.id !== id),
      }));
    });

    const offPruned = Events.On("clip:pruned", (e) => {
      const ids: string[] = e.data;
      setClips((prev) => ({
        pinned: prev.pinned.filter((c) => !ids.includes(c.id)),
        recent: prev.recent.filter((c) => !ids.includes(c.id)),
      }));
    });

    const offUpdated = Events.On("clip:updated", (e) => {
      const data: { id: string; content: string } = e.data;
      setClips((prev) => {
        const update = (clips: Clip[]) =>
          clips.map((c) =>
            c.id === data.id ? { ...c, content: data.content } : c
          );
        return { pinned: update(prev.pinned), recent: update(prev.recent) };
      });
    });

    const offPinToggled = Events.On("clip:pinToggled", (e) => {
      const data: { id: string; isPinned: boolean } = e.data;
      setClips((prev) => {
        const clip = prev.pinned.find((c) => c.id === data.id) ?? prev.recent.find((c) => c.id === data.id);
        if (!clip) return prev;
        const updated = { ...clip, isPinned: data.isPinned };
        if (data.isPinned) {
          return {
            pinned: [updated, ...prev.pinned.filter((c) => c.id !== data.id)],
            recent: prev.recent.filter((c) => c.id !== data.id),
          };
        }
        return {
          pinned: prev.pinned.filter((c) => c.id !== data.id),
          recent: [updated, ...prev.recent.filter((c) => c.id !== data.id)],
        };
      });
    });

    const offUnhidden = Events.On("clip:unhidden", (e) => {
      const id: string = e.data;
      setClips((prev) => {
        const update = (clips: Clip[]) =>
          clips.map((c) => c.id === id ? { ...c, isHidden: false } : c);
        return { pinned: update(prev.pinned), recent: update(prev.recent) };
      });
    });

    const offHidden = Events.On("clip:hidden", (e) => {
      const id: string = e.data;
      setClips((prev) => {
        const update = (clips: Clip[]) =>
          clips.map((c) => c.id === id ? { ...c, isHidden: true } : c);
        return { pinned: update(prev.pinned), recent: update(prev.recent) };
      });
    });

    const offSensitive = Events.On("sensitive:detected", () => {
      playSound("/sounds/notification.wav", localStorage.getItem("soundOn") !== "false", 1);
    });

    return () => {
      offAdded();
      offDeleted();
      offPruned();
      offUpdated();
      offPinToggled();
      offUnhidden();
      offHidden();
      offSensitive();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) {
        switch (e.key.toLowerCase()) {
          case "m":
            toggleMiniClip();
            break;
          case "s":
            toggleSound();
            break;
          case "h":
            toggleHideContent();
            break;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [toggleMiniClip, toggleSound, toggleHideContent]);

  return (
    <ClipContext.Provider
      value={{
        clips,
        clipsLoaded,
        getClips,
        addClip,
        renameClip,
        distinctLabels,
        activeLabels,
        toggleLabelFilter,
        clearLabelFilters,
        autoHideSensitive,
        toggleAutoHideSensitive,
        unhideClip,
        hideClip,
        soundOn,
        toggleSound,
        hideContent,
        toggleHideContent,
        isMiniClip,
        toggleMiniClip,
        isStartup,
        toggleStartup,
        isPaused,
        togglePause,
        ignoreList,
        addIgnoreEntry: addToIgnoreList,
        removeIgnoreEntry: removeFromIgnoreList,
        isQuickPaste,
        toggleQuickPaste,
        showQuickPasteConfirm,
        requestQuickPaste,
        cancelQuickPaste,
        confirmQuickPaste,
        isAlwaysOnTop,
        toggleAlwaysOnTop,
        isCursorSnap,
        toggleCursorSnap,
      }}
    >
      {children}
    </ClipContext.Provider>
  );
}

export function useClips() {
  const context = useContext(ClipContext);
  if (context === undefined) {
    throw new Error("useClips must be used within a ClipProvider");
  }
  return context;
}
