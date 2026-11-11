import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Box, Button, FormControlLabel, IconButton, MenuItem, Switch, TextField, Tooltip, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";

import { FormDialog, PageHeader, Panel, useToast } from "../../components/Kit/Kit";
import { listCategories, moveCategory, productCountByCategory, saveCategory } from "../../services/admin";

// Category names show in the website menu and header bar, so they are kept short (the API checks the same limit).
const CATEGORY_NAME_MAX = 30;

export default function Categories() {
    const { brand } = useTheme();
    const toast = useToast();
    const [cats, setCats] = useState([]);
    const [counts, setCounts] = useState({});
    const [edit, setEdit] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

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
    const move = async (id, dir) => {
        await moveCategory(id, dir);
        load();
    };

    const top = cats.filter((c) => !c.ParentCategoryId);
    const row = (c, depth, i, list) => (
        <Box key={c.CategoryId} sx={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", alignItems: "center", gap: 1, pl: depth ? 5 : 2, pr: 1.5, py: 1, borderBottom: `1px solid ${brand.color.line}`, bgcolor: depth ? "transparent" : brand.color.bg }}>
            <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: depth ? 500 : 700, fontSize: 14, color: c.IsActive ? brand.color.ink : brand.color.inkFaint }}>
                    {c.Name} {!c.IsActive && <Box component="span" sx={{ fontSize: 11, fontWeight: 700, color: brand.color.inkMuted, ml: 1 }}>HIDDEN</Box>}
                </Typography>
                <Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>/{c.Slug}</Typography>
            </Box>
            <Typography sx={{ fontSize: 12.5, color: brand.color.inkMuted, minWidth: 70, textAlign: "right" }}>{counts[c.CategoryId] || 0} items</Typography>
            <Box sx={{ display: "flex" }}>
                <Tooltip title="Move up"><span><IconButton size="small" disabled={i === 0} onClick={() => move(c.CategoryId, -1)} aria-label={`Move ${c.Name} up`}><ArrowUpwardRoundedIcon fontSize="small" /></IconButton></span></Tooltip>
                <Tooltip title="Move down"><span><IconButton size="small" disabled={i === list.length - 1} onClick={() => move(c.CategoryId, 1)} aria-label={`Move ${c.Name} down`}><ArrowDownwardRoundedIcon fontSize="small" /></IconButton></span></Tooltip>
            </Box>
            <Tooltip title="Edit"><IconButton size="small" onClick={() => { setError(""); setEdit({ ...c }); }} aria-label={`Edit ${c.Name}`}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip>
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
        </>
    );
}
