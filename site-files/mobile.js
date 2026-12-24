// Mobile layout (#84). On a phone-width screen the game box is scaled down to fit, like sandtris.com.
// The scale logic is plain and unit tested; the part that touches the page runs only in a browser.
(function () {
    const MOBILE_MAX_WIDTH = 610 // at or below this the mobile layout applies
    const BOX_WIDTH = 615 // the game box is this wide when it is not scaled
    const PAD_HEIGHT = 192 // the button pad under the box (#85)
    const BAR_HEIGHT = 140 // the row of buttons under the pad, not scaled (#86)

    // How much to shrink the game box for a screen this wide: never bigger than normal.
    function scaleFor(width) {
        if (!(width > 0)) return 1
        return Math.min(1, width / BOX_WIDTH)
    }

    // How tall the page content is: the scaled box and pad, then the unscaled button row.
    function pageHeight(boxHeight, scale) {
        return (boxHeight + PAD_HEIGHT) * scale + BAR_HEIGHT
    }

    function isMobile(width) {
        return width <= MOBILE_MAX_WIDTH
    }

    if (typeof module !== "undefined" && module.exports) module.exports = { pageHeight, BAR_HEIGHT, scaleFor, isMobile, MOBILE_MAX_WIDTH, BOX_WIDTH }
    if (typeof document === "undefined") return

    function apply() {
        const root = document.documentElement
        const box = document.getElementById("cnv")
        const wrap = document.getElementById("main2")
        if (!box || !wrap) return
        const width = window.innerWidth
        if (!isMobile(width)) {
            root.classList.remove("mobile")
            root.style.removeProperty("--mscale")
            wrap.style.removeProperty("height")
            return
        }
        const s = scaleFor(width)
        root.classList.add("mobile")
        root.style.setProperty("--mscale", s)
        // The unscaled box still takes its full height in the layout, so cut the page to the scaled height.
        // The button pad hangs below the box and scales with it, so it counts too; the button row is not scaled.
        wrap.style.height = pageHeight(box.offsetHeight, s) + "px"
    }

    apply()
    window.addEventListener("resize", apply)
    window.addEventListener("load", apply)
})()
