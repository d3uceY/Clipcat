import gsap from "gsap";

export function killAllAnimations(): void {
    gsap.globalTimeline.clear();
    gsap.killTweensOf("*");

    gsap.set(
        [
            ".paper-curtain-1",
            ".paper-curtain-2",
            ".pussy",
            "h1",
            ".torn-input",
        ],
        { clearProps: "all" }
    );
}
