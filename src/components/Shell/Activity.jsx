import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Alert, Button, Snackbar } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";

import { getActivity } from "../../services/admin";

// Live updates for the admin screens, without reloading the page.
// Every 20 seconds (and as soon as the owner comes back to the tab) the shell asks the API "anything new?"
// (GET /admin/activity). The answer is a small stamp that changes whenever an order or request changes.
//   - When the stamp changes, screens that use useActivityRefresh() reload their data quietly.
//   - When the change was made by a customer (new order, new request, accepted quote, "I've paid"...),
//     a pop-up says so, with a button to open it.
// Hidden tabs don't check. A failed check is retried at the next one.
const CHECK_EVERY_MS = 20000;
const RECHECK_ON_RETURN_AFTER_MS = 4000;

const ActivityContext = createContext("");

export function useActivityPoll() {
    const [stamp, setStamp] = useState("");
    const [news, setNews] = useState(null);
    const lastLatest = useRef(undefined);
    const lastCheckAt = useRef(0);

    useEffect(() => {
        let alive = true;
        let checking = false; // one check at a time, per mount (React may mount twice in development)
        const check = async () => {
            if (checking) return;
            checking = true;
            lastCheckAt.current = Date.now();
            try {
                const a = await getActivity();
                if (!alive || !a?.stamp) return;
                setStamp(a.stamp);
                const key = a.latest?.key || null;
                // The first answer only tells us where we are; after that, a new customer change gets a pop-up.
                if (lastLatest.current !== undefined && key && key !== lastLatest.current) setNews(a.latest);
                lastLatest.current = key;
            } catch {
                // API not reachable for a moment, or signed out (the sign-in page takes over): try again later.
            } finally {
                checking = false;
            }
        };
        check();
        const timer = setInterval(() => {
            if (document.visibilityState === "visible") check();
        }, CHECK_EVERY_MS);
        const onReturn = () => {
            if (document.visibilityState === "visible" && Date.now() - lastCheckAt.current > RECHECK_ON_RETURN_AFTER_MS) check();
        };
        document.addEventListener("visibilitychange", onReturn);
        window.addEventListener("focus", onReturn);
        return () => {
            alive = false;
            clearInterval(timer);
            document.removeEventListener("visibilitychange", onReturn);
            window.removeEventListener("focus", onReturn);
        };
    }, []);

    return { stamp, news, clearNews: () => setNews(null) };
}

export function ActivityProvider({ stamp, children }) {
    return <ActivityContext.Provider value={stamp}>{children}</ActivityContext.Provider>;
}

// Runs onChange (e.g. reload this screen's data) whenever an order or request changes after the screen opened.
export function useActivityRefresh(onChange) {
    const stamp = useContext(ActivityContext);
    const seen = useRef(stamp);
    const callback = useRef(onChange);
    callback.current = onChange;

    useEffect(() => {
        if (stamp === seen.current) return;
        const firstAnswer = !seen.current;
        seen.current = stamp;
        if (!firstAnswer) callback.current();
    }, [stamp]);
}

// "rajesh sent a new request · REQ-000110  [Open]"
export function ActivityPopup({ news, onClose }) {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const open = () => {
        navigate(news.kind === "order" ? `/orders/${news.id}` : `/requests/${news.id}`);
        onClose();
    };
    return (
        <Snackbar key={news?.key} open={Boolean(news)} autoHideDuration={9000} onClose={(e, reason) => reason !== "clickaway" && onClose()} anchorOrigin={{ vertical: "bottom", horizontal: "right" }}>
            <Alert
                severity="info"
                variant="filled"
                onClose={onClose}
                action={
                    <Button size="small" onClick={open} sx={{ color: brand.color.bg, fontWeight: 800 }}>
                        Open
                    </Button>
                }
                sx={{ bgcolor: brand.color.ink, color: brand.color.bg, alignItems: "center", "& .MuiAlert-icon": { color: brand.color.bg } }}
            >
                {news && (
                    <>
                        <strong>{news.customerName || "A customer"}</strong> {news.action} · {news.no}
                    </>
                )}
            </Alert>
        </Snackbar>
    );
}
