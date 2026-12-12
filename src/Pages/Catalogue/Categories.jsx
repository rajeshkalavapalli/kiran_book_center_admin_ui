import { useEffect, useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { Box, Button, FormControlLabel, IconButton, Link, MenuItem, Switch, TextField, Tooltip, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";

import { FormDialog, PageHeader, Panel, useToast } from "../../components/Kit/Kit";
import { deleteCategory, listCategories, listProducts, moveCategory, productCountByCategory, saveCategory } from "../../services/admin";

// Category names show in the website menu and header bar, so they are kept short (the API checks the same limit).
const CATEGORY_NAME_MAX = 30;
const DELETE_TOO = "DELETE"; // the delete box's choice to delete the products with the category

export default function Categories() {
    const { brand } = useTheme();
    const toast = useToast();
    const [cats, setCats] = useState([]);
    const [counts, setCounts] = useState({});
    const [edit, setEdit] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [deleting, setDeleting] = useState(null); // the category waiting for "Delete?" confirmation
    const [deleteError, setDeleteError] = useState("");
    const [moveTo, setMoveTo] = useState(""); // what happens to its products: DELETE_TOO or the category they move to
    const [hideProducts, setHideProducts] = useState(false);
    const [inside, setInside] = useState([]); // the products in the category being deleted

    const load = () => {
        listCategories().then((list) => {
            setCats(list);
            setCounts(productCountByCategory(list));
        });
    };
    useEffect(load, []);
    const [params, setParams] = useSearchParams();
    useEffect(() => {
        if (params.get("new") === "1") {
            setEdit({ Name: "", ParentCategoryId: "", Description: "", IsActive: true });
            setParams({}, { replace: true });
        }
    }, [params, setParams]);

    const save = async () => {
        setBusy(true);
        setError("");
        try {
            await saveCategory(edit);
            toast(edit.CategoryId ? "Category updated" : "Category added");
            setEdit(null);
            load();
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    };
    const remove = async () => {
        setBusy(true);
        setDeleteError("");
        try {
            await deleteCategory(deleting.CategoryId, deletingCount === 0 ? {} : moveTo === DELETE_TOO ? { deleteProducts: true } : { moveTo, hideProducts });
            toast(`"${deleting.Name}" deleted`);
            setDeleting(null);
            load();
        } catch (e) {
            setDeleteError(e.message);
        } finally {
            setBusy(false);
        }
    };
    const move = async (id, dir) => {
        await moveCategory(id, dir);
        load();
    };

    const top = cats.filter((c) => !c.ParentCategoryId);
    // On the website only when it and its parent are both shown.
    const isShown = (c) => c.IsActive && (!c.ParentCategoryId || cats.find((x) => x.CategoryId === c.ParentCategoryId)?.IsActive !== false);
    const askDelete = (c) => {
        setDeleteError("");
        setMoveTo("");
        setHideProducts(!isShown(c)); // products of a hidden category are hidden too: keep it that way unless told otherwise
        setDeleting(c);
        setInside([]);
        // The list includes the products of its sub-categories, which are deleted with it.
        const total = cats.filter((x) => x.CategoryId === c.CategoryId || x.ParentCategoryId === c.CategoryId).reduce((n, x) => n + (counts[x.CategoryId] || 0), 0);
        if (total) listProducts({ categoryId: c.CategoryId }).then(setInside).catch(() => null);
    };
    const deletingChildren = deleting ? cats.filter((c) => c.ParentCategoryId === deleting.CategoryId) : [];
    const deletingAll = deleting ? [deleting, ...deletingChildren] : [];
    const deletingCount = deletingAll.reduce((n, c) => n + (counts[c.CategoryId] || 0), 0);
    const deletingShelves = deletingAll.map((c) => c.ShelfTitle).filter(Boolean);
    const goingIds = deletingAll.map((c) => c.CategoryId);
    const moveTargets = deleting ? top.flatMap((t) => [t, ...cats.filter((c) => c.ParentCategoryId === t.CategoryId)]).filter((c) => !goingIds.includes(c.CategoryId)) : [];
    const them = deletingCount === 1 ? "it" : "them";
    const row = (c, depth, i, list) => (
        <Box key={c.CategoryId} sx={{ display: "grid", gridTemplateColumns: "1fr auto auto auto auto", alignItems: "center", gap: 1, pl: depth ? 5 : 2, pr: 1.5, py: 1, borderBottom: `1px solid ${brand.color.line}`, bgcolor: depth ? "transparent" : brand.color.bg }}>
            <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: depth ? 500 : 700, fontSize: 14, color: c.IsActive ? brand.color.ink : brand.color.inkFaint }}>
                    {c.Name} {!c.IsActive && <Box component="span" sx={{ fontSize: 11, fontWeight: 700, color: brand.color.inkMuted, ml: 1 }}>HIDDEN</Box>}
                </Typography>
                <Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>/{c.Slug}</Typography>
            </Box>
            <Typography sx={{ fontSize: 12.5, color: brand.color.inkMuted, minWidth: 70, textAlign: "right" }}>
                {counts[c.CategoryId] ? (
                    <Tooltip title="See these products">
                        <Link component={RouterLink} to={`/products?cat=${c.CategoryId}`} sx={{ color: brand.color.accent, fontWeight: 700 }}>
                            {counts[c.CategoryId]} {counts[c.CategoryId] === 1 ? "item" : "items"}
                        </Link>
                    </Tooltip>
                ) : "0 items"}
            </Typography>
            <Box sx={{ display: "flex" }}>
                <Tooltip title="Move up"><span><IconButton size="small" disabled={i === 0} onClick={() => move(c.CategoryId, -1)} aria-label={`Move ${c.Name} up`}><ArrowUpwardRoundedIcon fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Move down"><span><IconButton size="small" disabled={i === list.length - 1} onClick={() => move(c.CategoryId, 1)} aria-label={`Move ${c.Name} down`}><ArrowDownwardRoundedIcon fontSize="small" /></IconButton></span></Tooltip>
            </Box>
            <Tooltip title="Edit"><IconButton size="small" onClick={() => { setError(""); setEdit({ ...c }); }} aria-label={`Edit ${c.Name}`}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip>
            <Tooltip title="Delete"><IconButton size="small" onClick={() => askDelete(c)} aria-label={`Delete ${c.Name}`} sx={{ color: brand.color.danger }}><DeleteOutlineRoundedIcon fontSize="small" /></IconButton></Tooltip>
        </Box>
    );

    return (
        <>
            <PageHeader title="Categories" subtitle="Two levels, e.g. School Books → Class 10. The order here is the order on the website." actions={<Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => { setError(""); setEdit({ Name: "", ParentCategoryId: "", Description: "", IsActive: true }); }}>Add category</Button>} />
            <Panel pad={false} sx={{ maxWidth: 820 }}>
                {top.map((c, i) => (
                    <Box key={c.CategoryId}>
                        {row(c, 0, i, top)}
                        {cats.filter((s) => s.ParentCategoryId === c.CategoryId).map((s, j, list) => row(s, 1, j, list))}
                    </Box>
                ))}
            </Panel>

            <FormDialog open={Boolean(edit)} title={edit?.CategoryId ? "Edit category" : "New category"} onClose={() => setEdit(null)} onSubmit={save} busy={busy} error={error}>
                {edit && (
                    <>
                        <TextField
                            size="small"
                            label="Name"
                            value={edit.Name}
                            onChange={(e) => setEdit({ ...edit, Name: e.target.value.slice(0, CATEGORY_NAME_MAX) })}
                            helperText={`Short names fit the website menu best · ${edit.Name.length}/${CATEGORY_NAME_MAX}`}
                            slotProps={{ htmlInput: { maxLength: CATEGORY_NAME_MAX } }}
                            autoFocus
                        />
                        <TextField select size="small" label="Inside" value={edit.ParentCategoryId || ""} onChange={(e) => setEdit({ ...edit, ParentCategoryId: e.target.value })} slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}>
                            <MenuItem value="">Top level</MenuItem>
                            {top.filter((t) => t.CategoryId !== edit.CategoryId).map((t) => <MenuItem key={t.CategoryId} value={t.CategoryId}>{t.Name}</MenuItem>)}
                        </TextField>
                        <TextField size="small" label="Short description (optional)" multiline minRows={2} value={edit.Description || ""} onChange={(e) => setEdit({ ...edit, Description: e.target.value })} />
                        {edit.CategoryId && <FormControlLabel control={<Switch checked={edit.IsActive} onChange={(e) => setEdit({ ...edit, IsActive: e.target.checked })} />} label="Show on website" />}
                    </>
                )}
            </FormDialog>
            <FormDialog
                open={Boolean(deleting)}
                title={`Delete "${deleting?.Name || ""}"?`}
                onClose={() => setDeleting(null)}
                onSubmit={remove}
                submitLabel={!deletingCount ? (deletingChildren.length ? "Delete all" : "Delete") : moveTo === DELETE_TOO ? "Delete all" : "Move and delete"}
                busy={busy}
                disabled={deletingCount > 0 && !moveTo}
                error={deleteError}
                danger
            >
                <Typography sx={{ fontSize: 14, color: brand.color.inkSoft }}>
                    {deletingChildren.length > 0 ? (
                        <>This removes the category and its sub-categor{deletingChildren.length === 1 ? "y" : "ies"} <strong>{deletingChildren.map((c) => c.Name).join(", ")}</strong> for good and can&rsquo;t be undone.</>
                    ) : (
                        <>This removes the category for good and can&rsquo;t be undone.</>
                    )}
                </Typography>
                {deletingShelves.length > 0 && (
                    <Typography sx={{ fontSize: 13, color: brand.color.inkMuted }}>
                        The home page shelf <strong>{deletingShelves.join(", ")}</strong> uses it and will stop showing until you pick another category for it in Home page → Shelves.
                    </Typography>
                )}
                {deletingCount > 0 && (
                    <>
                        <Typography sx={{ fontSize: 14, color: brand.color.inkSoft }}>
                            There {deletingCount === 1 ? "is" : "are"} still <strong>{deletingCount} product{deletingCount === 1 ? "" : "s"}</strong> inside. Choose what to do with {them}.
                        </Typography>
                        {inside.length > 0 && (
                            <Box component="ul" sx={{ m: 0, pl: 2.5, maxHeight: 130, overflowY: "auto", fontSize: 14 }}>
                                {inside.map((p) => (
                                    <li key={p.ProductId}><Link component={RouterLink} to={`/products/${p.ProductId}`} sx={{ color: brand.color.accent, fontWeight: 700 }}>{p.Title}</Link></li>
                                ))}
                            </Box>
                        )}
                        <TextField select size="small" label="What to do" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                            <MenuItem value={DELETE_TOO} sx={{ color: brand.color.danger, fontWeight: 700 }}>Delete {them} too</MenuItem>
                            {moveTargets.map((c) => (
                                <MenuItem key={c.CategoryId} value={c.CategoryId} sx={{ pl: c.ParentCategoryId ? 4 : 2 }}>
                                    Move {them} to {c.Name}{isShown(c) ? "" : " (hidden)"}
                                </MenuItem>
                            ))}
                        </TextField>
                        {moveTo === DELETE_TOO ? (
                            <Typography sx={{ fontSize: 13, color: brand.color.inkMuted }}>
                                If customers already ordered {them}, their orders, invoices and your reports stay as they are.
                            </Typography>
                        ) : moveTo && (
                            <FormControlLabel control={<Switch checked={hideProducts} onChange={(e) => setHideProducts(e.target.checked)} />} label={`Hide ${them} on the website`} />
                        )}
                    </>
                )}
            </FormDialog>
        </>
    );
}
