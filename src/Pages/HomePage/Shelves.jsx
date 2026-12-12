import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, Button, CircularProgress, FormControlLabel, IconButton, MenuItem, Skeleton, Switch, TextField, Tooltip, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ViewCarouselOutlinedIcon from "@mui/icons-material/ViewCarouselOutlined";

import { EmptyState, FormDialog, Panel, useToast } from "../../components/Kit/Kit";
import BookCover from "../../components/BookCover/BookCover";
import { getHomeShelves, listCategories, previewHomeShelf, saveHomeShelves } from "../../services/admin";
import { rupees } from "../../configurations/format";

// Home page shelves: the rows of products on the website's home page. The owner adds up to 8, orders them and
// chooses what fills each one. Edits stay on this screen until Save; the website changes after saving.

const SOURCES = [
    { value: "CATEGORY", label: "A category", hint: "and its sub-categories" },
    { value: "BESTSELLERS", label: "Bestsellers", hint: "most ordered, last 30 days" },
    { value: "NEW", label: "New arrivals", hint: "latest added first" },
    { value: "OFFER", label: "On offer", hint: "biggest discount first" },
    { value: "FEATURED", label: "Featured", hint: "“Feature on home page” is on" },
    { value: "PRICE", label: "Under a price", hint: "e.g. up to ₹199" },
];
const SORTS = [
    { value: "featured", label: "Featured first" },
    { value: "newest", label: "Newest first" },
    { value: "priceLow", label: "Price: low to high" },
    { value: "discount", label: "Biggest discount first" },
];
const COUNTS = Array.from({ length: 17 }, (_, i) => i + 4); // 4 to 20
const ownsSort = (source) => source === "CATEGORY" || source === "PRICE";
const sourceOf = (value) => SOURCES.find((s) => s.value === value) || SOURCES[0];

let localId = 0;
const newShelf = () => ({
    ShelfId: `new-${++localId}`,
    Kicker: "",
    Title: "",
    Source: "NEW",
    CategoryId: null,
    MaxPrice: null,
    SortBy: null,
    ItemCount: 10,
    ShowOutOfStock: false,
    IsActive: true,
    MatchCount: null,
    Preview: [],
});

// The fields that are saved; used to tell whether anything changed since the last save.
const snapshot = (list) => JSON.stringify(list.map(({ ShelfId, Kicker, Title, Source, CategoryId, MaxPrice, SortBy, ItemCount, ShowOutOfStock, IsActive }) => [ShelfId, Kicker || "", Title, Source, CategoryId, MaxPrice, SortBy, ItemCount, ShowOutOfStock, IsActive]));

// Enough filled in to ask the server what the shelf would show.
const canPreview = (s) => (s.Source !== "CATEGORY" || s.CategoryId) && (s.Source !== "PRICE" || Number(s.MaxPrice) > 0);

// Categories as a flat list with sub-categories indented under their parent.
const categoryOptions = (cats) => {
    const tops = cats.filter((c) => !c.ParentCategoryId);
    return tops.flatMap((t) => [{ ...t, depth: 0 }, ...cats.filter((c) => c.ParentCategoryId === t.CategoryId).map((c) => ({ ...c, depth: 1, parentHidden: !t.IsActive }))]);
};

/* ---------------- one row in the list ---------------- */
function ShelfRow({ shelf, index, count, selected, categoryName, onSelect, onMove, onToggle, onDelete }) {
    const { brand } = useTheme();
    const c = brand.color;
    const src = sourceOf(shelf.Source);
    const what =
        shelf.Source === "CATEGORY" ? `Category · ${categoryName || "none chosen"}` : shelf.Source === "PRICE" ? `Up to ${shelf.MaxPrice ? rupees(shelf.MaxPrice) : "…"}` : src.label;
    const sortLabel = ownsSort(shelf.Source) ? SORTS.find((s) => s.value === (shelf.SortBy || "featured"))?.label : null;
    const empty = shelf.MatchCount === 0;
    const chip = (label, tone = "plain") => (
        <Box component="span" sx={{ fontSize: 12, fontWeight: 700, px: 1, py: 0.2, borderRadius: `${brand.radius.pill}px`, whiteSpace: "nowrap", ...(tone === "src" ? { bgcolor: c.accentMist, color: c.accent } : tone === "warn" ? { bgcolor: c.amberMist, color: c.amberDark } : { bgcolor: c.surface, color: c.inkSoft }) }}>
            {label}
        </Box>
    );
    return (
        <Box
            onClick={onSelect}
            sx={{
                display: "grid",
                gridTemplateColumns: "auto minmax(0, 1fr) auto",
                gap: 1.5,
                alignItems: "center",
                px: 2,
                py: 1.5,
                cursor: "pointer",
                borderBottom: `1px solid ${c.line}`,
                "&:last-of-type": { borderBottom: 0 },
                bgcolor: selected ? c.surface : "transparent",
                boxShadow: selected ? `inset 3px 0 0 ${c.accent}` : "none",
                opacity: shelf.IsActive ? 1 : 0.6,
                "&:hover": { bgcolor: c.surface },
            }}
        >
            <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }} onClick={(e) => e.stopPropagation()}>
                <IconButton size="small" aria-label="Move up" disabled={index === 0} onClick={() => onMove(-1)} sx={{ p: 0.25 }}><ArrowUpwardRoundedIcon sx={{ fontSize: 16 }} /></IconButton>
                <IconButton size="small" aria-label="Move down" disabled={index === count - 1} onClick={() => onMove(1)} sx={{ p: 0.25 }}><ArrowDownwardRoundedIcon sx={{ fontSize: 16 }} /></IconButton>
            </Box>
            <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{shelf.Title || <Box component="span" sx={{ color: c.inkFaint }}>Untitled shelf</Box>}</Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.6, alignItems: "center" }}>
                    {chip(what, "src")}
                    {sortLabel && chip(sortLabel)}
                    {!shelf.IsActive
                        ? chip("Switched off")
                        : empty
                          ? chip("No products yet: hidden on the website", "warn")
                          : shelf.MatchCount != null && (
                                <Typography component="span" sx={{ fontSize: 12.5, color: c.inkMuted }}>
                                    {Math.min(shelf.MatchCount, shelf.ItemCount)} of {shelf.MatchCount} {shelf.MatchCount === 1 ? "product" : "products"}
                                </Typography>
                            )}
                </Box>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }} onClick={(e) => e.stopPropagation()}>
                <Tooltip title={shelf.IsActive ? "Shown on the website" : "Hidden from the website"}>
                    <Switch size="small" checked={shelf.IsActive} onChange={(e) => onToggle(e.target.checked)} inputProps={{ "aria-label": "Show on the website" }} />
                </Tooltip>
                <Tooltip title="Delete shelf">
                    <IconButton size="small" aria-label="Delete shelf" onClick={onDelete}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton>
                </Tooltip>
            </Box>
        </Box>
    );
}

/* ---------------- editor for the selected shelf ---------------- */
function ShelfEditor({ shelf, categories, onChange }) {
    const { brand } = useTheme();
    const c = brand.color;
    const [preview, setPreview] = useState({ loading: false, error: "" });
    const timer = useRef(null);
    const set = (patch) => onChange({ ...shelf, ...patch });
    const options = useMemo(() => categoryOptions(categories), [categories]);

    // Ask what the shelf would show whenever what fills it changes (not for title edits).
    const key = [shelf.Source, shelf.CategoryId, shelf.MaxPrice, shelf.SortBy, shelf.ItemCount, shelf.ShowOutOfStock].join("|");
    const latest = useRef(shelf);
    latest.current = shelf;
    useEffect(() => {
        clearTimeout(timer.current);
        if (!canPreview(shelf)) {
            setPreview({ loading: false, error: "" });
            return undefined;
        }
        setPreview({ loading: true, error: "" });
        timer.current = setTimeout(() => {
            previewHomeShelf(latest.current)
                .then((r) => {
                    setPreview({ loading: false, error: "" });
                    onChange({ ...latest.current, MatchCount: r.MatchCount, Preview: r.Preview });
                })
                .catch((e) => setPreview({ loading: false, error: e.message }));
        }, 350);
        return () => clearTimeout(timer.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    const pickSource = (value) => set({ Source: value, SortBy: ownsSort(value) ? shelf.SortBy || "featured" : null, CategoryId: value === "CATEGORY" ? shelf.CategoryId : null, MaxPrice: value === "PRICE" ? shelf.MaxPrice : null });

    return (
        <Box sx={{ display: "grid", gap: 2 }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1.4fr" }, gap: 1.5 }}>
                <TextField label="Small heading" value={shelf.Kicker || ""} onChange={(e) => set({ Kicker: e.target.value.slice(0, 40) })} helperText="The red line above the title, e.g. Exam season" size="small" />
                <TextField label="Title" required value={shelf.Title} onChange={(e) => set({ Title: e.target.value.slice(0, 60) })} helperText={`${shelf.Title.length}/60`} size="small" error={!shelf.Title.trim()} />
            </Box>

            <Box>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: c.inkSoft, mb: 0.75 }}>Fill this shelf with</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(3, 1fr)" }, gap: 1 }}>
                    {SOURCES.map((s) => {
                        const on = shelf.Source === s.value;
                        return (
                            <Box
                                key={s.value}
                                component="button"
                                type="button"
                                aria-pressed={on}
                                onClick={() => pickSource(s.value)}
                                sx={{ textAlign: "left", font: "inherit", cursor: "pointer", p: 1.1, borderRadius: `${brand.radius.sm}px`, border: on ? `1.5px solid ${c.accent}` : `1px solid ${c.lineStrong}`, bgcolor: on ? c.accentMist : c.card, color: on ? c.accent : c.ink, "&:hover": { borderColor: on ? c.accent : c.inkMuted } }}
                            >
                                <Box sx={{ fontSize: 13, fontWeight: 700 }}>{s.label}</Box>
                                <Box sx={{ fontSize: 11.5, color: on ? c.accentDark : c.inkMuted, mt: 0.2 }}>{s.hint}</Box>
                            </Box>
                        );
                    })}
                </Box>
            </Box>

            {(shelf.Source === "CATEGORY" || shelf.Source === "PRICE" || ownsSort(shelf.Source)) && (
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}>
                    {shelf.Source === "CATEGORY" && (
                        <TextField select size="small" label="Category" value={shelf.CategoryId || ""} onChange={(e) => set({ CategoryId: e.target.value || null })} error={!shelf.CategoryId}>
                            {options.map((o) => (
                                <MenuItem key={o.CategoryId} value={o.CategoryId} sx={{ pl: o.depth ? 4 : 2 }}>
                                    {o.Name}
                                    {(!o.IsActive || o.parentHidden) && <Box component="span" sx={{ ml: 1, fontSize: 12, color: c.inkMuted }}>(hidden on website)</Box>}
                                </MenuItem>
                            ))}
                        </TextField>
                    )}
                    {shelf.Source === "PRICE" && (
                        <TextField
                            size="small"
                            label="Up to (₹)"
                            type="number"
                            value={shelf.MaxPrice ?? ""}
                            onChange={(e) => set({ MaxPrice: e.target.value === "" ? null : Number(e.target.value) })}
                            error={!(Number(shelf.MaxPrice) > 0)}
                            slotProps={{ htmlInput: { min: 1, max: 100000, step: 1 } }}
                        />
                    )}
                    <TextField select size="small" label="Order" value={shelf.SortBy || "featured"} onChange={(e) => set({ SortBy: e.target.value })}>
                        {SORTS.map((s) => <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>)}
                    </TextField>
                </Box>
            )}

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}>
                <TextField select size="small" label="How many products" value={shelf.ItemCount} onChange={(e) => set({ ItemCount: Number(e.target.value) })}>
                    {COUNTS.map((n) => <MenuItem key={n} value={n}>{n}</MenuItem>)}
                </TextField>
                <TextField select size="small" label="Out-of-stock items" value={shelf.ShowOutOfStock ? "show" : "hide"} onChange={(e) => set({ ShowOutOfStock: e.target.value === "show" })}>
                    <MenuItem value="hide">Hide them</MenuItem>
                    <MenuItem value="show">Show them last</MenuItem>
                </TextField>
            </Box>

            <FormControlLabel control={<Switch checked={shelf.IsActive} onChange={(e) => set({ IsActive: e.target.checked })} />} label={<Typography sx={{ fontWeight: 600, fontSize: 14 }}>Show on the website</Typography>} />

            <Box>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: c.inkSoft, mb: 0.75, display: "flex", alignItems: "center", gap: 1 }}>
                    Preview
                    {preview.loading ? <CircularProgress size={12} /> : shelf.MatchCount != null && canPreview(shelf) && <Box component="span" sx={{ fontWeight: 500, color: c.inkMuted }}>· {shelf.MatchCount} {shelf.MatchCount === 1 ? "product matches" : "products match"}</Box>}
                </Typography>
                {preview.error ? (
                    <Alert severity="warning">{preview.error}</Alert>
                ) : !canPreview(shelf) ? (
                    <Typography variant="body2" sx={{ color: c.inkMuted }}>{shelf.Source === "CATEGORY" ? "Choose a category to see which products it shows." : "Enter a price to see which products it shows."}</Typography>
                ) : shelf.MatchCount === 0 ? (
                    <Typography variant="body2" sx={{ color: c.amberDark }}>Nothing matches yet, so the website skips this shelf until products are added.</Typography>
                ) : (
                    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 1, maxWidth: 420 }}>
                        {(shelf.Preview || []).map((p) => (
                            <Tooltip key={p.ProductId} title={`${p.Title} · ${rupees(p.SellingPrice)}`}>
                                <Box sx={{ minWidth: 0 }}><BookCover product={p} mini /></Box>
                            </Tooltip>
                        ))}
                    </Box>
                )}
            </Box>
        </Box>
    );
}

/* ---------------- the tab ---------------- */
export default function ShelvesEditor({ header }) {
    const { brand } = useTheme();
    const toast = useToast();
    const [shelves, setShelves] = useState(null);
    const [maxShelves, setMaxShelves] = useState(8);
    const [categories, setCategories] = useState([]);
    const [selected, setSelected] = useState(null);
    const [saved, setSaved] = useState("");
    const [error, setError] = useState("");
    const [loadError, setLoadError] = useState("");
    const [busy, setBusy] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const apply = (result) => {
        setShelves(result.shelves);
        setMaxShelves(result.maxShelves);
        setSaved(snapshot(result.shelves));
        return result.shelves;
    };

    useEffect(() => {
        Promise.all([getHomeShelves(), listCategories()])
            .then(([result, cats]) => {
                const list = apply(result);
                setCategories(cats);
                setSelected(list[0]?.ShelfId || null);
            })
            .catch((e) => setLoadError(e.message));
    }, []);

    const dirty = shelves && snapshot(shelves) !== saved;
    const current = shelves?.find((s) => s.ShelfId === selected) || null;
    const catName = (id) => categories.find((c) => c.CategoryId === id)?.Name;

    const update = (next) => setShelves((list) => list.map((s) => (s.ShelfId === next.ShelfId ? next : s)));
    const move = (i, dir) =>
        setShelves((list) => {
            const next = [...list];
            [next[i], next[i + dir]] = [next[i + dir], next[i]];
            return next;
        });
    const add = () => {
        const shelf = newShelf();
        setShelves((list) => [...list, shelf]);
        setSelected(shelf.ShelfId);
    };
    const remove = () => {
        setShelves((list) => {
            const next = list.filter((s) => s.ShelfId !== deleting.ShelfId);
            if (selected === deleting.ShelfId) setSelected(next[0]?.ShelfId || null);
            return next;
        });
        setDeleting(null);
    };

    const save = async () => {
        setError("");
        const untitled = shelves.findIndex((s) => !s.Title.trim());
        if (untitled >= 0) {
            setSelected(shelves[untitled].ShelfId);
            setError(`Shelf ${untitled + 1} needs a title.`);
            return;
        }
        setBusy(true);
        try {
            const list = apply(await saveHomeShelves(shelves));
            // New shelves get their real id when saved: keep the same position selected.
            const at = shelves.findIndex((s) => s.ShelfId === selected);
            setSelected(list[at]?.ShelfId || list[0]?.ShelfId || null);
            toast("Home page shelves saved");
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };

    const actions = (
        <Button variant="contained" onClick={save} disabled={!dirty || busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <CheckRoundedIcon />}>
            Save
        </Button>
    );

    if (loadError) {
        return (
            <>
                {header(null)}
                <Alert severity="warning">{loadError}</Alert>
            </>
        );
    }

    const full = shelves && shelves.length >= maxShelves;

    return (
        <>
            {header(actions)}
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.25fr) minmax(0, 1fr)" }, gap: 2.5, alignItems: "start" }}>
                <Panel
                    title="Shelves"
                    subtitle={shelves ? `${shelves.length} of ${maxShelves} · shown top to bottom` : " "}
                    pad={false}
                    action={
                        <Tooltip title={full ? `Up to ${maxShelves} shelves` : ""}>
                            <span>
                                <Button size="small" variant="outlined" startIcon={<AddRoundedIcon />} onClick={add} disabled={!shelves || full}>Add shelf</Button>
                            </span>
                        </Tooltip>
                    }
                >
                    {!shelves ? (
                        <Box sx={{ p: 2, display: "grid", gap: 1 }}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={58} />)}</Box>
                    ) : shelves.length === 0 ? (
                        <EmptyState icon={ViewCarouselOutlinedIcon} title="No shelves yet" body="Add a shelf to show a row of products on the home page." action={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={add}>Add shelf</Button>} />
                    ) : (
                        shelves.map((s, i) => (
                            <ShelfRow
                                key={s.ShelfId}
                                shelf={s}
                                index={i}
                                count={shelves.length}
                                selected={s.ShelfId === selected}
                                categoryName={s.CategoryName || catName(s.CategoryId)}
                                onSelect={() => setSelected(s.ShelfId)}
                                onMove={(dir) => move(i, dir)}
                                onToggle={(on) => update({ ...s, IsActive: on })}
                                onDelete={() => setDeleting(s)}
                            />
                        ))
                    )}
                    {shelves?.length > 0 && (
                        <Box sx={{ px: 2, py: 1.25, bgcolor: brand.color.surface, borderTop: `1px solid ${brand.color.line}`, fontSize: 12.5, color: brand.color.inkMuted }}>
                            The school kits spotlight sits after the first shelf. Shelves with nothing to show are skipped on the website.
                        </Box>
                    )}
                </Panel>

                <Panel title="Edit shelf" subtitle={current ? "Changes go live when you press Save" : null}>
                    {current ? (
                        <ShelfEditor key={current.ShelfId} shelf={current} categories={categories} onChange={update} />
                    ) : (
                        <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>{shelves ? "Pick a shelf on the left, or add one." : "Loading…"}</Typography>
                    )}
                </Panel>
            </Box>

            <FormDialog open={!!deleting} title="Delete this shelf?" onClose={() => setDeleting(null)} onSubmit={remove} submitLabel="Delete" danger>
                <Typography variant="body2">
                    &ldquo;{deleting?.Title || "Untitled shelf"}&rdquo; will be removed from the home page when you press Save. To keep it for later, switch it off instead.
                </Typography>
            </FormDialog>
        </>
    );
}
