import { useEffect, useMemo, useState } from "react";
import { Box, Button, IconButton, InputAdornment, Switch, TextField, Tooltip, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom";

import BookCover from "../../components/BookCover/BookCover";
import { NetBadge } from "../../components/PriceTag/PriceTag";
import { DataTable, FilterBar, FormDialog, PageHeader, Panel, SelectFilter, StatusTabs, useToast } from "../../components/Kit/Kit";
import { deleteProduct, listCategories, listProducts, setProductActive } from "../../services/admin";
import { PRODUCT_TYPE_LABEL, rupees } from "../../configurations/format";

export default function Products() {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const toast = useToast();
    const [params, setParams] = useSearchParams();
    const [rows, setRows] = useState(null);
    const [cats, setCats] = useState([]);
    const [deleting, setDeleting] = useState(null); // the product waiting for "Delete?" confirmation
    const [deleteError, setDeleteError] = useState("");
    const [busy, setBusy] = useState(false);
    const filters = useMemo(() => ({ q: params.get("q") || "", categoryId: params.get("cat") || "", type: params.get("type") || "", stock: params.get("stock") || "", status: params.get("status") || "" }), [params]);
    const [q, setQ] = useState(filters.q);

    const set = (key, value) => {
        const next = new URLSearchParams(params);
        if (value) next.set(key, value);
        else next.delete(key);
        setParams(next, { replace: true });
    };

    useEffect(() => {
        listCategories().then(setCats);
    }, []);
    useEffect(() => {
        const t = setTimeout(() => set("q", q.trim()), 250);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [q]);
    // Tabs (stock / visibility) filter locally so each can show its count.
    useEffect(() => {
        let live = true;
        listProducts({ ...filters, stock: "", status: "" }).then((r) => live && setRows(r));
        return () => {
            live = false;
        };
    }, [filters]);

    const view = filters.stock || filters.status || "";
    const groups = {
        low: (p) => p.StockQty > 0 && p.StockQty <= p.LowStockAt,
        out: (p) => p.StockQty === 0,
        hidden: (p) => !p.IsActive,
        active: (p) => p.IsActive,
    };
    const count = (fn) => (rows ? rows.filter(fn).length : null);
    const tabs = [
        { value: "", label: "All products", count: count(() => true) },
        { value: "active", label: "On website", count: count(groups.active) },
        { value: "low", label: "Running low", count: count(groups.low) },
        { value: "out", label: "Out of stock", count: count(groups.out) },
        { value: "hidden", label: "Hidden", count: count(groups.hidden) },
    ];
    const shown = (rows || []).filter((p) => !view || groups[view](p));
    const setView = (v) => {
        const next = new URLSearchParams(params);
        next.delete("stock");
        next.delete("status");
        if (v === "low" || v === "out") next.set("stock", v);
        if (v === "active" || v === "hidden") next.set("status", v);
        setParams(next, { replace: true });
    };

    const toggle = async (p, e) => {
        e.stopPropagation();
        try {
            const updated = await setProductActive(p.ProductId, !p.IsActive);
            setRows((rs) => rs.map((r) => (r.ProductId === p.ProductId ? { ...r, IsActive: updated.IsActive } : r)));
            toast(updated.IsActive ? "Shown on the website" : "Hidden from the website");
        } catch (err) {
            toast(`Not changed: ${err.message}`, "error");
        }
    };

    const remove = async () => {
        setBusy(true);
        setDeleteError("");
        try {
            await deleteProduct(deleting.ProductId);
            setRows((rs) => rs.filter((r) => r.ProductId !== deleting.ProductId));
            toast(`"${deleting.Title}" deleted`);
            setDeleting(null);
        } catch (e) {
            setDeleteError(e.message);
        } finally {
            setBusy(false);
        }
    };

    const top = cats.filter((c) => !c.ParentCategoryId);
    // Each top category followed by its sub-categories (a top category also lists the products of its sub-categories).
    const categoryOptions = top.flatMap((t) => [[t.CategoryId, t.Name], ...cats.filter((c) => c.ParentCategoryId === t.CategoryId).map((c) => [c.CategoryId, `${t.Name} → ${c.Name}`])]);

    return (
        <>
            <PageHeader
                title="Products"
                subtitle={rows ? `${shown.length} of ${rows.length} products` : " "}
                actions={<Button component={RouterLink} to="/products/new" variant="contained" startIcon={<AddRoundedIcon />}>Add product</Button>}
            />
            <Panel pad={false}>
                <StatusTabs tabs={tabs} value={view} onChange={setView} />
                <FilterBar inCard>
                    <TextField size="small" placeholder="Search title, author, ISBN or SKU" value={q} onChange={(e) => setQ(e.target.value)} sx={{ width: { xs: "100%", sm: 300 } }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon fontSize="small" /></InputAdornment> } }} />
                    <SelectFilter label="Category" value={filters.categoryId} onChange={(v) => set("cat", v)} options={[["", "All categories"], ...categoryOptions]} width={190} />
                    <SelectFilter label="Type" value={filters.type} onChange={(v) => set("type", v)} options={[["", "All types"], ...Object.entries(PRODUCT_TYPE_LABEL)]} width={150} />
                </FilterBar>
                <DataTable
                    loading={!rows}
                    rows={shown}
                    onRow={(p) => navigate(`/products/${p.ProductId}`)}
                    empty="No products match these filters."
                    columns={[
                        {
                            key: "t",
                            label: "Product",
                            render: (p) => (
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 240 }}>
                                    <Box sx={{ width: 34, flexShrink: 0, opacity: p.IsActive ? 1 : 0.45 }}>
                                        <BookCover product={p} mini />
                                    </Box>
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography sx={{ fontWeight: 600, fontSize: 13.5, lineHeight: 1.3, color: p.IsActive ? brand.color.ink : brand.color.inkMuted }}>{p.Title}</Typography>
                                        <Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>{[p.Author, p.Publisher, p.Isbn].filter(Boolean).join(" · ")}</Typography>
                                    </Box>
                                </Box>
                            ),
                        },
                        { key: "c", label: "Category", render: (p) => <Box sx={{ fontSize: 13 }}>{p.CategoryName}<Box sx={{ fontSize: 11.5, color: brand.color.inkMuted }}>{PRODUCT_TYPE_LABEL[p.ProductType]}</Box></Box> },
                        {
                            key: "pr",
                            label: "Price",
                            align: "right",
                            render: (p) => (
                                <Box sx={{ whiteSpace: "nowrap" }}>
                                    <strong>{rupees(p.SellingPrice)}</strong>
                                    <Box sx={{ fontSize: 11.5, color: brand.color.inkMuted }}>{p.PricingMode === "NET" ? <NetBadge /> : `MRP ${rupees(p.Mrp)} · ${p.DiscountPercent || 0}% off`}</Box>
                                </Box>
                            ),
                        },
                        { key: "g", label: "GST", align: "right", render: (p) => `${p.GstPercent}%` },
                        {
                            key: "s",
                            label: "Stock",
                            align: "right",
                            render: (p) => <Box sx={{ fontWeight: 700, color: p.StockQty === 0 ? brand.color.danger : p.StockQty <= p.LowStockAt ? brand.color.warn : brand.color.ink }}>{p.StockQty}</Box>,
                        },
                        { key: "a", label: "On site", align: "center", render: (p) => <Switch size="small" checked={p.IsActive} onClick={(e) => toggle(p, e)} slotProps={{ input: { "aria-label": `Show ${p.Title} on the website` } }} /> },
                        {
                            key: "d",
                            label: "",
                            align: "center",
                            render: (p) => (
                                <Tooltip title="Delete">
                                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); setDeleteError(""); setDeleting(p); }} aria-label={`Delete ${p.Title}`} sx={{ color: brand.color.danger }}>
                                        <DeleteOutlineRoundedIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            ),
                        },
                    ]}
                />
            </Panel>
            <FormDialog open={Boolean(deleting)} title={`Delete "${deleting?.Title || ""}"?`} onClose={() => setDeleting(null)} onSubmit={remove} submitLabel="Delete" busy={busy} error={deleteError} danger>
                <Typography sx={{ fontSize: 14, color: brand.color.inkSoft }}>
                    It will be removed from the website and from your products. This can&rsquo;t be undone.
                </Typography>
                <Typography sx={{ fontSize: 13, color: brand.color.inkMuted }}>
                    If customers already ordered it, their orders, invoices and your reports stay as they are.
                </Typography>
            </FormDialog>
        </>
    );
}
