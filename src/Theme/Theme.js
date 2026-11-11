import { alpha, createTheme } from "@mui/material/styles";

// =========================================================
// KIRAN BOOK CENTER ADMIN DESIGN SYSTEM · "IVORY AND OXBLOOD"
//
// Warm ivory canvas, white cards, deep ink text and ONE oxblood accent, with a
// touch of gold. Serif headings (Fraunces) over a readable sans (Manrope).
// Every visual value in the admin comes from BRAND below. Components read them
// through theme.brand.* and never hard-code colours, fonts or radii.
// The admin has its own copy of this file; the customer site keeps "Modern commerce".
// =========================================================

export const BRAND = {
    color: {
        ink: "#1B1712", // headings, primary text, dark surfaces
        inkSoft: "#3D362D", // body text
        inkMuted: "#6F6658", // secondary text
        inkFaint: "#A39886", // hints, disabled

        canvas: "#F6F2EA", // the page behind the cards (sign-in and the admin shell)
        bg: "#FFFFFF",
        surface: "#F4EEE4", // soft panels, hover, table heads
        surfaceDeep: "#EAE1D2",
        card: "#FFFFFF", // cards and panels (with a hairline border)
        line: "#E6DDCE", // hairline borders
        lineStrong: "#D3C7B3",

        accent: "#7A1F2B", // oxblood: primary actions, active states
        accentDark: "#5E1621",
        accentMist: "#F5E8E7",
        gold: "#A9843F", // small highlights only

        steel: "#4A4238", // secondary actions, icons
        steelDark: "#2E2820",
        steelMist: "#F1ECE3",

        amber: "#A3650F", // attention: quotes waiting, payments due
        amberDark: "#7D4B08",
        amberMist: "#FAEFD9",

        success: "#2F7A4D",
        successMist: "#E7F2E9",
        warn: "#B4501A", // low stock
        danger: "#C0362C", // brighter than the oxblood accent so errors never look like actions
        dangerMist: "#FBEAE6",
        white: "#FFFFFF",
    },

    // Muted tints for the placeholder shown until a product has a real photo.
    cover: ["#1F3A5F", "#7C2D12", "#4B5563", "#3F3D7A", "#134E4A", "#78350F", "#831843", "#0F172A"],

    font: {
        display: "'Fraunces', 'Iowan Old Style', Georgia, serif",
        body: "'Manrope', system-ui, -apple-system, 'Segoe UI', sans-serif",
        mono: "'JetBrains Mono', ui-monospace, 'Cascadia Mono', Consolas, monospace",
    },

    radius: { xs: 6, sm: 10, md: 14, lg: 20, pill: 999 },

    shadow: {
        card: "0 1px 2px rgba(60,40,20,0.05), 0 4px 16px -8px rgba(60,40,20,0.12)",
        lift: "0 2px 4px rgba(60,40,20,0.06), 0 16px 40px -16px rgba(60,40,20,0.26)",
        book: "0 1px 2px rgba(60,40,20,0.10), 0 10px 24px -12px rgba(60,40,20,0.35)",
    },

    motion: { fast: "150ms cubic-bezier(.2,.7,.3,1)", base: "220ms cubic-bezier(.2,.7,.3,1)" },

    layout: { maxWidth: 1280, gutter: { xs: 2, md: 4 } },
};

const c = BRAND.color;

const theme = createTheme({
    palette: {
        mode: "light",
        primary: { main: c.accent, dark: c.accentDark, light: c.accentMist, contrastText: c.white },
        secondary: { main: c.ink, dark: "#000000", light: c.steelMist, contrastText: c.white },
        success: { main: c.success, light: c.successMist },
        warning: { main: c.warn },
        error: { main: c.danger },
        text: { primary: c.ink, secondary: c.inkMuted, disabled: c.inkFaint },
        background: { default: c.bg, paper: c.card },
        divider: c.line,
    },
    shape: { borderRadius: BRAND.radius.sm },
    typography: {
        fontFamily: BRAND.font.body,
        fontSize: 14,
        h1: { fontFamily: BRAND.font.display, fontWeight: 600, fontSize: "clamp(2rem, 4.2vw, 3.25rem)", lineHeight: 1.08, letterSpacing: "-0.03em" },
        h2: { fontFamily: BRAND.font.display, fontWeight: 600, fontSize: "clamp(1.5rem, 2.6vw, 2rem)", lineHeight: 1.15, letterSpacing: "-0.02em" },
        h3: { fontFamily: BRAND.font.display, fontWeight: 600, fontSize: "clamp(1.25rem, 2vw, 1.5rem)", lineHeight: 1.2, letterSpacing: "-0.015em" },
        h4: { fontFamily: BRAND.font.display, fontWeight: 600, fontSize: "1.2rem", lineHeight: 1.25, letterSpacing: "-0.01em" },
        h5: { fontFamily: BRAND.font.display, fontWeight: 600, fontSize: "1.02rem", lineHeight: 1.3 },
        h6: { fontFamily: BRAND.font.body, fontWeight: 700, fontSize: "0.95rem" },
        subtitle1: { fontSize: "1.05rem", lineHeight: 1.65, color: c.inkSoft },
        body1: { fontSize: "0.95rem", lineHeight: 1.65 },
        body2: { fontSize: "0.875rem", lineHeight: 1.6 },
        caption: { fontSize: "0.78rem", lineHeight: 1.5 },
        overline: { fontFamily: BRAND.font.body, fontWeight: 700, fontSize: "0.72rem", letterSpacing: "0.12em", lineHeight: 1.6 },
        button: { fontWeight: 700, textTransform: "none", letterSpacing: 0 },
    },
    components: {
        MuiCssBaseline: {
            styleOverrides: {
                body: { backgroundColor: c.bg, color: c.ink, WebkitFontSmoothing: "antialiased" },
                "::selection": { backgroundColor: alpha(c.accent, 0.18) },
                a: { color: "inherit" },
                img: { maxWidth: "100%", display: "block" },
            },
        },
        MuiButton: {
            defaultProps: { disableElevation: true },
            styleOverrides: {
                root: { borderRadius: BRAND.radius.sm, paddingInline: 18, minHeight: 42, transition: `background-color ${BRAND.motion.fast}, border-color ${BRAND.motion.fast}, transform ${BRAND.motion.fast}` },
                sizeLarge: { minHeight: 50, paddingInline: 26, fontSize: "0.98rem" },
                sizeSmall: { minHeight: 34, paddingInline: 12 },
                contained: { "&:active": { transform: "translateY(1px)" } },
                outlined: { borderColor: c.lineStrong, color: c.ink, backgroundColor: c.card, "&:hover": { borderColor: c.ink, backgroundColor: c.card } },
                text: { "&:hover": { backgroundColor: c.surface } },
            },
        },
        MuiIconButton: { styleOverrides: { root: { borderRadius: BRAND.radius.sm, color: c.ink } } },
        MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { backgroundImage: "none" }, outlined: { borderColor: c.line } } },
        MuiOutlinedInput: {
            styleOverrides: {
                root: {
                    backgroundColor: c.card,
                    borderRadius: BRAND.radius.sm,
                    "& .MuiOutlinedInput-notchedOutline": { borderColor: c.lineStrong },
                    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: c.inkMuted },
                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: c.accent, borderWidth: 1.5 },
                    "&.Mui-focused": { boxShadow: `0 0 0 3px ${alpha(c.accent, 0.12)}` },
                },
            },
        },
        MuiChip: { styleOverrides: { root: { borderRadius: BRAND.radius.pill, fontWeight: 600 } } },
        MuiBadge: { styleOverrides: { badge: { fontWeight: 700, fontSize: 11, minWidth: 18, height: 18 } } },
        MuiCheckbox: { styleOverrides: { root: { color: c.lineStrong, "&.Mui-checked": { color: c.accent } } } },
        MuiRadio: { styleOverrides: { root: { "&.Mui-checked": { color: c.accent } } } },
        MuiSwitch: { styleOverrides: { switchBase: { "&.Mui-checked": { color: c.white, "& + .MuiSwitch-track": { backgroundColor: c.accent, opacity: 1 } } } } },
        MuiLink: { defaultProps: { underline: "hover" }, styleOverrides: { root: { color: c.accent, fontWeight: 700 } } },
        MuiDivider: { styleOverrides: { root: { borderColor: c.line } } },
        MuiTooltip: { styleOverrides: { tooltip: { backgroundColor: c.ink, fontSize: 12, borderRadius: BRAND.radius.xs } } },
        MuiDrawer: { styleOverrides: { paper: { backgroundColor: c.bg } } },
        MuiToggleButton: { styleOverrides: { root: { borderColor: c.lineStrong, color: c.inkSoft, "&.Mui-selected": { backgroundColor: c.ink, color: c.white, "&:hover": { backgroundColor: c.ink } } } } },
        MuiDialog: { styleOverrides: { paper: { borderRadius: BRAND.radius.md } } },
        MuiTab: { styleOverrides: { root: { "&.Mui-selected": { color: c.ink } } } },
        MuiTabs: { styleOverrides: { indicator: { backgroundColor: c.accent, height: 2.5 } } },
        MuiAlert: { styleOverrides: { root: { borderRadius: BRAND.radius.sm } } },
    },
});

theme.brand = BRAND;

export default theme;
