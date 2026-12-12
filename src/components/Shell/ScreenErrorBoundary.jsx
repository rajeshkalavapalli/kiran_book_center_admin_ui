import { Component } from "react";
import { Box, Button, Typography } from "@mui/material";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";

// Catches an error inside one admin screen so the rest of the admin (sidebar, header, other screens) keeps working.
// Without it, one broken screen leaves the whole admin blank until the page is reloaded.
// Moving to another screen (a new resetKey) clears the error.
export default class ScreenErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidCatch(error, info) {
        console.error("Admin screen error:", error, info?.componentStack);
    }

    componentDidUpdate(prev) {
        if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
    }

    render() {
        if (!this.state.error) return this.props.children;
        return (
            <Box sx={(t) => ({ maxWidth: 520, mx: "auto", mt: 6, p: 4, textAlign: "center", bgcolor: t.brand.color.card, border: `1px solid ${t.brand.color.line}`, borderRadius: `${t.brand.radius.md}px` })}>
                <Box sx={(t) => ({ width: 52, height: 52, mx: "auto", mb: 2, borderRadius: "14px", display: "grid", placeItems: "center", bgcolor: t.brand.color.dangerMist, color: t.brand.color.danger })}>
                    <ReportProblemOutlinedIcon />
                </Box>
                <Typography variant="h4" component="h1">This screen ran into a problem</Typography>
                <Typography variant="body2" sx={(t) => ({ color: t.brand.color.inkMuted, mt: 1 })}>
                    Nothing was saved or lost. Reload the screen, or pick another one from the menu.
                </Typography>
                <Typography sx={(t) => ({ mt: 2, fontFamily: t.brand.font.mono, fontSize: 12, color: t.brand.color.inkFaint, wordBreak: "break-word" })}>{String(this.state.error?.message || this.state.error)}</Typography>
                <Button variant="contained" sx={{ mt: 2.5 }} onClick={() => window.location.reload()}>Reload</Button>
            </Box>
        );
    }
}
