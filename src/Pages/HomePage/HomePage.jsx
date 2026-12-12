import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Autocomplete, Box, Button, CircularProgress, IconButton, Skeleton, TextField, Tooltip, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import ImageNotSupportedOutlinedIcon from "@mui/icons-material/ImageNotSupportedOutlined";
import { Link as RouterLink, useSearchParams } from "react-router-dom";

import { PageHeader, Panel, StatusTabs, useToast } from "../../components/Kit/Kit";
import ShelvesEditor from "./Shelves";
import BookCover from "../../components/BookCover/BookCover";
import { getHomeHero, getProduct, listProducts, saveHomeHero } from "../../services/admin";

// The website's home page hero: the owner picks up to 3 products and, for each, which photo to show.
// Empty slots are filled automatically on the website (featured, exam picks, new arrivals).

const SLOTS = [1, 2, 3];
const emptySlot = (n) => ({ SlotNumber: n, Product: null, ImageKey: null });

/* ---------------- product search ---------------- */
function ProductSearch({ exclude, onPick }) {
    const [input, setInput] = useState("");
    const [options, setOptions] = useState([]);
    const [loading, setLoading] = useState(false);
    const timer = useRef(null);

    useEffect(() => {
        clearTimeout(timer.current);
        setLoading(true);
        timer.current = setTimeout(() => {
            listProducts({ q: input.trim(), status: "active" })
                .then((list) => setOptions(list.filter((p) => !exclude.includes(p.ProductId)).slice(0, 20)))
                .catch(() => setOptions([]))
                .finally(() => setLoading(false));
        }, 250);
        return () => {
            clearTimeout(timer.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [input]);

    return (
        <Autocomplete
            options={options}
            loading={loading}
            filterOptions={(x) => x}
            getOptionLabel={(p) => p.Title || ""}
            isOptionEqualToValue={(a, b) => a.ProductId === b.ProductId}
            onInputChange={(_, v) => setInput(v)}
            onChange={(_, p) => p && onPick(p)}
            noOptionsText={input ? "No shown products match" : "No products on the website yet"}
            renderOption={(props, p) => {
                const { key, ...rest } = props;
                return (
                    <Box component="li" key={key} {...rest} sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
                        <Box sx={{ width: 30, flexShrink: 0 }}>
                            <BookCover product={p} mini />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}>{p.Title}</Typography>
                            <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
                                {p.Images?.length ? `${p.Images.length} photo${p.Images.length > 1 ? "s" : ""}` : "No photo yet"} · {p.StockQty} in stock
                            </Typography>
                        </Box>
                    </Box>
                );
            }}
            renderInput={(params) => (
                <TextField
                    {...params}
                    size="small"
                    label="Search products"
                    placeholder="Title, author, ISBN"
                    // MUI 9 passes the input settings as params.slotProps.input (there is no params.InputProps).
                    slotProps={{
                        ...params.slotProps,
                        input: { ...params.slotProps?.input, endAdornment: <>{loading ? <CircularProgress size={16} /> : null}{params.slotProps?.input?.endAdornment}</> },
                    }}
                />
            )}
        />
    );
}

/* ---------------- one slot ---------------- */
function SlotCard({ slot, index, count, exclude, onChange, onMove }) {
    const { brand } = useTheme();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const p = slot.Product;
    const photos = p?.Images || [];
    const chosen = slot.ImageKey || photos[0] || null;

    const pick = async (summary) => {
        setError("");
        setLoading(true);
        try {
            const full = await getProduct(summary.ProductId); // all of its photos, not just the main one
            onChange({ ...slot, Product: { ProductId: full.ProductId, Title: full.Title, Author: full.Author, ProductType: full.ProductType, StockQty: full.StockQty, Slug: full.Slug, Images: full.Images || [] }, ImageKey: null });
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Panel
            title={`Slot ${slot.SlotNumber}`}
            subtitle={index === 1 ? "Centre, largest" : index === 0 ? "Left" : "Right"}
            action={
                <Box sx={{ display: "flex", gap: 0.5 }}>
                    <Tooltip title="Move up">
                        <span>
                            <IconButton size="small" disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move slot ${slot.SlotNumber} up`}>
                                <ArrowUpwardRoundedIcon fontSize="small" />
                            </IconButton>
                        </span>
                    </Tooltip>
                    <Tooltip title="Move down">
                        <span>
                            <IconButton size="small" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move slot ${slot.SlotNumber} down`}>
                                <ArrowDownwardRoundedIcon fontSize="small" />
                            </IconButton>
                        </span>
                    </Tooltip>
                    {p && (
                        <Tooltip title="Clear this slot">
                            <IconButton size="small" onClick={() => onChange({ ...slot, Product: null, ImageKey: null })} aria-label={`Clear slot ${slot.SlotNumber}`}>
                                <CloseRoundedIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                </Box>
            }
        >
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {loading ? (
                <Skeleton variant="rounded" height={120} />
            ) : !p ? (
                <Box>
                    <ProductSearch exclude={exclude} onPick={pick} />
                    <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 1.25 }}>Empty: the website fills this slot automatically.</Typography>
                </Box>
            ) : (
                <Box sx={{ display: "grid", gridTemplateColumns: "84px 1fr", gap: 2, alignItems: "start" }}>
                    <BookCover product={{ ...p, Images: chosen ? [chosen] : [] }} compact />
                    <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 700, lineHeight: 1.3 }}>{p.Title}</Typography>
                        {p.Author && <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>{p.Author}</Typography>}
                        <Box component={RouterLink} to={`/products/${p.ProductId}`} sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, mt: 0.5, fontSize: 13, color: brand.color.accent, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}>
                            Edit product <OpenInNewRoundedIcon sx={{ fontSize: 14 }} />
                        </Box>

                        <Typography sx={{ mt: 2, mb: 1, fontSize: 13, fontWeight: 700, color: brand.color.inkSoft }}>Photo to show</Typography>
                        {photos.length ? (
                            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                                {photos.map((src, i) => {
                                    const on = src === chosen;
                                    return (
                                        <Box
                                            key={src}
                                            component="button"
                                            type="button"
                                            onClick={() => onChange({ ...slot, ImageKey: i === 0 ? null : src })}
                                            aria-pressed={on}
                                            aria-label={`Use photo ${i + 1}${i === 0 ? " (main photo)" : ""}`}
                                            sx={{ position: "relative", width: 64, height: 84, p: 0, border: `2px solid ${on ? brand.color.accent : brand.color.line}`, borderRadius: "8px", overflow: "hidden", cursor: "pointer", bgcolor: brand.color.surface, "&:hover": { borderColor: on ? brand.color.accent : brand.color.lineStrong }, "&:focus-visible": { outline: `2px solid ${brand.color.accent}`, outlineOffset: 2 } }}
                                        >
                                            <Box component="img" src={src} alt="" sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                                            {on && (
                                                <Box sx={{ position: "absolute", top: 4, right: 4, width: 18, height: 18, borderRadius: "50%", bgcolor: brand.color.accent, color: brand.color.white, display: "grid", placeItems: "center" }}>
                                                    <CheckRoundedIcon sx={{ fontSize: 13 }} />
                                                </Box>
                                            )}
                                            {i === 0 && <Box sx={{ position: "absolute", left: 0, right: 0, bottom: 0, fontSize: 9.5, fontWeight: 700, py: 0.25, textAlign: "center", bgcolor: "rgba(27,23,18,0.65)", color: brand.color.white }}>MAIN</Box>}
                                        </Box>
                                    );
                                })}
                            </Box>
                        ) : (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: 1.25, borderRadius: "8px", bgcolor: brand.color.amberMist, color: brand.color.amberDark, fontSize: 13 }}>
                                <ImageNotSupportedOutlinedIcon sx={{ fontSize: 18 }} />
                                No photos yet: the website shows a placeholder cover. Add photos in the product editor.
                            </Box>
                        )}
                    </Box>
                </Box>
            )}
        </Panel>
    );
}

/* ---------------- page ---------------- */
function HeroEditor({ header }) {
    const { brand } = useTheme();
    const toast = useToast();
    const [slots, setSlots] = useState(null);
    const [saved, setSaved] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const load = () =>
        getHomeHero()
            .then((list) => {
                const full = SLOTS.map((n) => list.find((s) => s.SlotNumber === n) || emptySlot(n));
                setSlots(full);
                setSaved(JSON.stringify(full));
            })
            .catch((e) => {
                setError(e.message);
                setSlots(SLOTS.map(emptySlot));
            });
    useEffect(() => {
        load();
    }, []);

    const dirty = slots && JSON.stringify(slots) !== saved;
    const chosenIds = useMemo(() => (slots || []).filter((s) => s.Product).map((s) => s.Product.ProductId), [slots]);

    const update = (i, next) => setSlots((list) => list.map((s, n) => (n === i ? next : s)));
    // Moving swaps what's in the slots; the slot numbers stay 1, 2, 3.
    const move = (i, dir) =>
        setSlots((list) => {
            const j = i + dir;
            if (j < 0 || j >= list.length) return list;
            const next = list.map((s) => ({ ...s }));
            [next[i].Product, next[j].Product] = [next[j].Product, next[i].Product];
            [next[i].ImageKey, next[j].ImageKey] = [next[j].ImageKey, next[i].ImageKey];
            return next;
        });

    const save = async () => {
        setError("");
        setBusy(true);
        try {
            const list = await saveHomeHero(slots);
            const full = SLOTS.map((n) => list.find((s) => s.SlotNumber === n) || emptySlot(n));
            setSlots(full);
            setSaved(JSON.stringify(full));
            toast("Home page hero saved");
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            {header(
                <>
                    <Button variant="contained" onClick={save} disabled={!dirty || busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <CheckRoundedIcon />}>
                        Save
                    </Button>
                </>
            )}
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            {/* Live preview, as the website lays the covers out */}
            <Panel title="Preview" subtitle="Left · centre · right, as on the website" sx={{ mb: 2.5 }}>
                <Box sx={{ position: "relative", height: 190, maxWidth: 420, mx: "auto" }}>
                    {slots ? (
                        [0, 1, 2].map((i) => {
                            const s = slots[i];
                            const pos = [
                                { left: "6%", width: "30%", rotate: -8, z: 1 },
                                { left: "33%", width: "34%", rotate: 1, z: 2 },
                                { right: "6%", width: "29%", rotate: 8, z: 1 },
                            ][i];
                            const img = s.ImageKey || s.Product?.Images?.[0];
                            return (
                                <Box key={i} sx={{ position: "absolute", bottom: 12, left: pos.left, right: pos.right, width: pos.width, zIndex: pos.z, transform: `rotate(${pos.rotate}deg)`, filter: "drop-shadow(0 10px 14px rgba(40,30,15,.25))" }}>
                                    {s.Product ? (
                                        <BookCover product={{ ...s.Product, Images: img ? [img] : [] }} compact />
                                    ) : (
                                        <Box sx={{ aspectRatio: "3 / 4", borderRadius: "9px", border: `2px dashed ${brand.color.lineStrong}`, display: "grid", placeItems: "center", fontSize: 11.5, color: brand.color.inkMuted, textAlign: "center", px: 1, bgcolor: brand.color.surface }}>
                                            Auto
                                        </Box>
                                    )}
                                </Box>
                            );
                        })
                    ) : (
                        <Skeleton variant="rounded" height={170} />
                    )}
                </Box>
            </Panel>

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "repeat(3, 1fr)" }, gap: 2 }}>
                {slots
                    ? slots.map((s, i) => (
                          <SlotCard
                              key={s.SlotNumber}
                              slot={s}
                              index={i}
                              count={slots.length}
                              exclude={chosenIds.filter((id) => id !== s.Product?.ProductId)}
                              onChange={(next) => update(i, next)}
                              onMove={(dir) => move(i, dir)}
                          />
                      ))
                    : SLOTS.map((n) => <Skeleton key={n} variant="rounded" height={220} />)}
            </Box>

            <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 2 }}>
                Only products shown on the website can be picked. If a chosen product is later hidden, the website fills its slot automatically until you pick another.
            </Typography>
        </>
    );
}

/* ---------------- page: hero books | shelves ---------------- */
const TABS = [
    { value: "hero", label: "Hero books", subtitle: "Choose up to 3 products for the top of the shop's home page, and which photo of each to show." },
    { value: "shelves", label: "Shelves", subtitle: "The rows of products further down the home page, in your order. Each one fills itself from what you choose." },
];

export default function HomePage() {
    const [params, setParams] = useSearchParams();
    const tab = TABS.find((t) => t.value === params.get("tab")) || TABS[0];
    // Each tab renders this header with its own Save button.
    const header = (actions) => (
        <>
            <PageHeader kicker="Website" title="Home page" subtitle={tab.subtitle} actions={actions} />
            <Box sx={{ mt: -1.5, mb: 2.5 }}>
                <StatusTabs tabs={TABS} value={tab.value} onChange={(v) => setParams(v === "hero" ? {} : { tab: v })} />
            </Box>
        </>
    );
    return tab.value === "shelves" ? <ShelvesEditor header={header} /> : <HeroEditor header={header} />;
}
