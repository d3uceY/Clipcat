import { useCallback, useEffect, useState } from "react";
import { Window } from "@wailsio/runtime";
import { useClips } from "@/contexts/ClipContext";
import { playSound } from "@/utils/play-sound";
import { GetPlatform } from "../../../../bindings/Clipcat/app";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { UpdateInfo } from "@/features/settings/components/about-dialog"
import SettingsPanel from "@/features/settings/components/settings-panel"
import { closeTour } from "@/utils/onboarding"

interface WindowControlsProps {
    updateAvailable?: UpdateInfo | null;
    onCheckUpdate?: () => Promise<void>;
}

export default function WindowControls({ updateAvailable, onCheckUpdate }: WindowControlsProps) {
    const [fullScreen, setFullScreen] = useState<boolean>(false);
    const { soundOn, isMiniClip, isQuickPaste, showQuickPasteConfirm, requestQuickPaste, cancelQuickPaste, confirmQuickPaste } = useClips();
    const [dialogOpen, setDialogOpen]                   = useState(false);
    const [platform, setPlatform]                       = useState("");

    useEffect(() => {
        GetPlatform().then(setPlatform).catch(() => setPlatform(""));
        Window.IsMaximised().then(setFullScreen).catch(() => {});
    }, []);


    const handleQuickPasteToggle = async () => {
        if (isQuickPaste) {
            playSound('/sounds/switch-on.mp3', soundOn, 1);
            await requestQuickPaste();
        } else {
            requestQuickPaste();
        }
    };

    const handleConfirmQuickPaste = async () => {
        setDialogOpen(false);
        await confirmQuickPaste();
        Window.Hide();
    };

    const handleSettingsClick = useCallback(() => {
        playSound('/sounds/crank.mp3', soundOn, 1);
        if (!dialogOpen) {
            closeTour();
            playSound('/sounds/paper-collect.mp3', soundOn, 1);
        }
        setDialogOpen(!dialogOpen);
    }, [dialogOpen, soundOn]);


    const handleWindowScreen = async () => {
        const isMax = await Window.IsMaximised();
        if (isMax) { Window.UnMaximise(); setFullScreen(false); }
        else        { Window.Maximise();  setFullScreen(true);  }
    };


    return (
        <div className="window-controls flex flex-row-reverse items-center fixed z-40 top-0 right-0 md:mr-[2%] md:pt-3 pt-2 mr-2 gap-4">

            <div className="mt-1 relative z-10">
                <button id="tour-settings" onClick={handleSettingsClick} className="relative z-10">
                    <img src="/settings.png" alt="settings" className="h-5 shadow-md/30" />
                    {updateAvailable && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 border border-white pointer-events-none" />
                    )}
                </button>

                <div
                    data-settings-overlay
                    className="fixed inset-0 z-50 flex items-center justify-center"
                    style={{ display: dialogOpen ? "flex" : "none" }}
                >
                    <div className="absolute inset-0 bg-black/40" onClick={handleSettingsClick} />
                    <SettingsPanel
                        onClose={handleSettingsClick}
                        onQuickPasteToggle={handleQuickPasteToggle}
                        updateAvailable={updateAvailable}
                        onCheckUpdate={onCheckUpdate}
                        platform={platform}
                    />
                </div>
            </div>

            {!isMiniClip && platform === "windows" && (
                <div className="flex items-center gap-1" style={{ '--wails-draggable': 'no-drag' } as React.CSSProperties}>
                    <button onClick={() => Window.Minimise()}>
                        <img src="/minimize.png" alt="minimize" className="h-5 shadow-md/30" />
                    </button>
                    <button onClick={handleWindowScreen}>
                        <img src={fullScreen ? "/unmaximise.png" : "/maximize.png"} alt="maximize" className="h-5 shadow-md/30" />
                    </button>
                    <button onClick={() => Window.Hide()}>
                        <img src="/close.png" alt="close" className="h-5 shadow-md/30" />
                    </button>
                </div>
            )}

            <Dialog open={showQuickPasteConfirm} onOpenChange={(open) => { if (!open) cancelQuickPaste(); }}>
                <DialogContent showCloseButton={false} className="hand-drawn lined thin p-6 bg-[#F9F5E6] max-w-sm border-0 sm:rounded-none">
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <h2 className="text-lg font-bold">Enable Quick Paste?</h2>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                Clipcat will slip into the system tray and stay out of your way.
                            </p>
                            <ul className="text-sm mt-1 space-y-1.5">
                                <li>
                                    <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-mono leading-none bg-foreground/10 border border-foreground/25 rounded">
                                        {platform === "darwin" ? "âŒ˜" : "Ctrl"}<span className="opacity-40">+</span>Shift<span className="opacity-40">+</span>V
                                    </kbd>
                                    {" "}summon Clipcat from any window
                                </li>
                                <li>Click the content on a clip to fire it into the last window you used</li>
                                <li>The tray icon also brings Clipcat back whenever you need it (Windows only)</li>
                            </ul>
                        </div>
                        <div className="flex justify-end gap-2 pt-1">
                            <button
                                onClick={cancelQuickPaste}
                                className="rounded px-3 py-1 text-sm bg-foreground/5 hover:bg-foreground/10 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmQuickPaste}
                                className="rounded px-3 py-1 text-sm bg-foreground text-white hover:opacity-80 transition-opacity"
                            >
                                Enable &amp; Hide
                            </button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
