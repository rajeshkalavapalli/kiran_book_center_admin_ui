import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, Button, FormControlLabel, IconButton, Link, MenuItem, Skeleton, Switch, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import StarBorderRoundedIcon from "@mui/icons-material/StarBorderRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { Link as RouterLink, useNavigate, useParams, useSearchParams } from "react-router-dom";

import BookCover from "../../components/BookCover/BookCover";
import PriceTag from "../../components/PriceTag/PriceTag";
import { PageHeader, Panel, moneyInput, useToast } from "../../components/Kit/Kit";
import { getProduct, getRequest, listCategories, saveProduct, validateProduct } from "../../services/admin";
import { PRODUCT_TYPE_LABEL, rupees } from "../../configurations/format";

const BLANK = {
    ProductType: "BOOK", CategoryId: "", Title: "", Sku: "", Author: "", Publisher: "", Isbn: "", Edition: "", PublishYear: "", Language: "English",
    ClassLevel: "", Board: "", Subject: "", Description: "", Mrp: "", PricingMode: "DISCOUNT", DiscountPercent: "", NetPrice: "", GstPercent: 0, HsnCode: "4901",
    StockQty: 0, LowStockAt: 5, WeightGrams: "", FreeShipping: false, IsFeatured: false, IsActive: true, Images: [],
};
// Usual HSN / GST per type. [Confirm rates with the shop's accountant.]
const TYPE_DEFAULTS = { BOOK: { HsnCode: "4901", GstPercent: 0 }, KIT: { HsnCode: "4901", GstPercent: 0 }, NOTEBOOK: { HsnCode: "4820", GstPercent: 12 }, STATIONERY: { HsnCode: "9608", GstPercent: 18 } };
const MAX_IMAGES = 6;
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

function Section({ title, hint, children }) {
    const { brand } = useTheme();
    return (
        <Panel title={title}>
            {hint && <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: -0.5, mb: 2 }}>{hint}</Typography>}
            {children}
        </Panel>
    );
}

const grid = (cols) => ({ display: "grid", gridTemplateColumns: { xs: "1fr", sm: cols }, gap: 2 });

export default function ProductEditor() {
    const { brand } = useTheme();
    const { productId } = useParams();
    const isNew = !productId;
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const toast = useToast();
    const fileRef = useRef(null);
    const [form, setForm] = useState(isNew ? BLANK : null);
    const [cats, setCats] = useState([]);
    const [errors, setErrors] = useState({});
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [fromRequest, setFromRequest] = useState(null);

    useEffect(() => {
        listCategories().then(setCats);
        if (!isNew) getProduct(productId).then((p) => setForm({ ...BLANK, ...p, DiscountPercent: p.DiscountPercent ?? "", NetPrice: p.NetPrice ?? "", PublishYear: p.PublishYear ?? "", WeightGrams: p.WeightGrams ?? "" })).catch((e) => setError(e.message));
    }, [isNew, productId]);

    // "Add to catalogue" from a customer request: prefill from that line.
    useEffect(() => {
        const rid = params.get("fromRequest");
        const line = Number(params.get("line"));
        if (!isNew || !rid) return;
        getRequest(rid).then((r) => {
            const it = r.Items.find((i) => i.LineNumber === line);
            if (!it) return;
            setFromRequest({ requestId: rid, line, requestNo: r.RequestNo });
            setForm((f) => ({ ...f, Title: it.Title, Author: it.Author || "", Publisher: it.Publisher || "", ClassLevel: it.ClassLevel || "", Mrp: it.QuotedUnitPrice || "", GstPercent: it.GstPercent ?? 0, HsnCode: it.HsnCode || "4901" }));
        });
    }, [isNew, params]);

    const preview = useMemo(() => {
        if (!form) return null;
        const mrp = Number(form.Mrp) || 0;
        const selling = form.PricingMode === "NET" ? Number(form.NetPrice) || 0 : Math.round(mrp * (100 - (Number(form.DiscountPercent) || 0))) / 100;
        return { ...form, Mrp: mrp, SellingPrice: selling, DiscountPercent: Number(form.DiscountPercent) || 0 };
    }, [form]);

    if (!form) return error ? <Alert severity="error">{error}</Alert> : <Skeleton variant="rounded" height={420} />;

    const set = (key) => (e) => {
        const value = e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e;
        setForm((f) => {
            const next = { ...f, [key]: value };
            return next;
        });
        if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
    };

    const setType = (type) => setForm((f) => ({ ...f, ProductType: type, ...(isNew ? TYPE_DEFAULTS[type] : {}) }));

    const setMode = (_, mode) => {
        if (!mode) return;
        // NET switches the discount off (and vice versa), matching the database rule.
        setForm((f) => ({ ...f, PricingMode: mode, DiscountPercent: mode === "NET" ? "" : f.DiscountPercent, NetPrice: mode === "NET" ? f.NetPrice || f.Mrp : "" }));
        setErrors((x) => ({ ...x, DiscountPercent: undefined, NetPrice: undefined }));
    };

    const addImages = (files) => {
        const list = [...files];
        const bad = list.find((f) => !["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > MAX_IMAGE_BYTES);
        if (bad) {
            setError(`"${bad.name}" can't be used. Use JPG, PNG or WebP up to 3 MB.`);
            return;
        }
        setError("");
        list.slice(0, MAX_IMAGES - form.Images.length).forEach((file) => {
            const reader = new FileReader();
            reader.onload = () => setForm((f) => ({ ...f, Images: [...f.Images, reader.result].slice(0, MAX_IMAGES) }));
            reader.readAsDataURL(file);
        });
    };
    const makePrimary = (i) => setForm((f) => ({ ...f, Images: [f.Images[i], ...f.Images.filter((_, n) => n !== i)] }));
    const removeImage = (i) => setForm((f) => ({ ...f, Images: f.Images.filter((_, n) => n !== i) }));

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        const v = validateProduct(form);
        setErrors(v);
        if (Object.keys(v).length) {
            setError("Please fix the highlighted fields.");
            return;
        }
        setBusy(true);
        try {
            const saved = await saveProduct({ ...form, fromRequest });
            toast(`${isNew ? "Product added" : "Product updated"}: ${saved.Title || form.Title}`);
            // back to the list, which loads afresh; a product made from a request goes back to that request
            navigate(fromRequest ? `/requests/${fromRequest.requestId}` : "/products", { replace: true });
        } catch (err) {
            setErrors(err.errors || {});
            setError(err.message);
            toast(`${isNew ? "Product not added" : "Changes not saved"}: ${err.message}`, "error");
        } finally {
            setBusy(false);
        }
    };

    const top = cats.filter((c) => !c.ParentCategoryId);
    const tf = (key, label, extra = {}) => <TextField size="small" label={label} value={form[key] ?? ""} onChange={set(key)} error={Boolean(errors[key])} helperText={errors[key] || extra.helperText} fullWidth {...extra} />;
    const saving = preview.Mrp > preview.SellingPrice ? preview.Mrp - preview.SellingPrice : 0;

    return (
        <Box component="form" onSubmit={submit} noValidate>
            <Button component={RouterLink} to="/products" startIcon={<ArrowBackRoundedIcon />} size="small" sx={{ color: brand.color.inkSoft, mb: 1 }}>Products</Button>
            <PageHeader
                kicker={isNew ? "New product" : "Edit product"}
                title={form.Title || (isNew ? "Add a product" : "Untitled")}
                subtitle={fromRequest ? `From customer request ${fromRequest.requestNo}, line ${fromRequest.line}` : undefined}
                actions={
                    <>
                        {!isNew && <Button component={RouterLink} to={`/stock?product=${productId}`} variant="outlined" sx={{ bgcolor: brand.color.card }}>Stock history</Button>}
                        <Button type="submit" variant="contained" disabled={busy}>{busy ? "Saving…" : isNew ? "Add product" : "Save changes"}</Button>
                    </>
                }
            />
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 340px" }, gap: 2.5, alignItems: "start" }}>
                <Box sx={{ display: "grid", gap: 2.5, minWidth: 0 }}>
                    <Section title="What is it?">
                        <ToggleButtonGroup exclusive size="small" value={form.ProductType} onChange={(_, v) => v && setType(v)} sx={{ mb: 2.5, flexWrap: "wrap" }}>
                            {Object.entries(PRODUCT_TYPE_LABEL).map(([k, l]) => (
                                <ToggleButton key={k} value={k} sx={{ px: 2, textTransform: "none", fontWeight: 600 }}>{l}</ToggleButton>
                            ))}
                        </ToggleButtonGroup>
                        <Box sx={{ display: "grid", gap: 2 }}>
                            {tf("Title", "Title *", { autoFocus: isNew })}
                                <TextField select size="small" label="Category *" value={form.CategoryId} onChange={set("CategoryId")} error={Boolean(errors.CategoryId)} helperText={errors.CategoryId}>
                                    {top.flatMap((c) => [
                                        <MenuItem key={c.CategoryId} value={c.CategoryId} sx={{ fontWeight: 700 }}>{c.Name}</MenuItem>,
                                        ...cats.filter((s) => s.ParentCategoryId === c.CategoryId).map((s) => <MenuItem key={s.CategoryId} value={s.CategoryId} sx={{ pl: 4 }}>{s.Name}</MenuItem>),
                                    ])}
                                </TextField>
                            {(form.ProductType === "BOOK" || form.ProductType === "KIT") && (
                                <Box sx={grid("1fr 1fr")}>
                                    {tf("Author", "Author")}
                                    {tf("Publisher", "Publisher")}
                                    {tf("Isbn", "ISBN (optional)", { onChange: (e) => set("Isbn")(e.target.value.replace(/[^0-9Xx]/g, "").toUpperCase().slice(0, 13)), helperText: errors.Isbn || "Leave it empty if the book has none", slotProps: { htmlInput: { style: { fontFamily: brand.font.mono } } } })}
                                    {tf("Edition", "Edition")}
                                    {tf("PublishYear", "Year", { type: "number" })}
                                    {tf("Language", "Language")}
                                </Box>
                            )}
                            {form.ProductType !== "BOOK" && form.ProductType !== "KIT" && <Box sx={grid("1fr 1fr")}>{tf("Publisher", "Brand / maker")}{tf("Sku", "SKU (optional)")}</Box>}
                            <Box sx={grid("1fr 1fr 1fr")}>
                                {tf("ClassLevel", "Class / year", { placeholder: "Class 10" })}
                                {tf("Board", "Board", { placeholder: "State Board" })}
                                {tf("Subject", "Subject")}
                            </Box>
                            {tf("Description", "Description", { multiline: true, minRows: 3, helperText: "Write in your own words. Don't copy the publisher's back-cover text." })}
                        </Box>
                    </Section>

                    <Section title="Price" hint="Choose one: a discount on the MRP, or a fixed net price. Net price turns the discount off.">
                        <ToggleButtonGroup exclusive value={form.PricingMode} onChange={setMode} sx={{ mb: 2.5 }}>
                            <ToggleButton value="DISCOUNT" sx={{ px: 2.5, textTransform: "none", fontWeight: 700, "&.Mui-selected": { bgcolor: brand.color.accentMist, color: brand.color.accentDark } }}>Discount on MRP</ToggleButton>
                            <ToggleButton value="NET" sx={{ px: 2.5, textTransform: "none", fontWeight: 700, "&.Mui-selected": { bgcolor: brand.color.amberMist, color: brand.color.amberDark } }}>Net price (no discount)</ToggleButton>
                        </ToggleButtonGroup>
                        <Box sx={grid("1fr 1fr 1fr")}>
                            {tf("Mrp", "MRP *", { ...moneyInput, onChange: (e) => set("Mrp")(e.target.value.replace(/[^\d.]/g, "")) })}
                            {tf("DiscountPercent", "Discount %", {
                                disabled: form.PricingMode === "NET",
                                onChange: (e) => set("DiscountPercent")(e.target.value.replace(/[^\d.]/g, "")),
                                helperText: form.PricingMode === "NET" ? "Off for net-price items" : errors.DiscountPercent || "0 to 90",
                                slotProps: { input: { endAdornment: <Box component="span" sx={{ color: "text.secondary" }}>%</Box> } },
                            })}
                            {tf("NetPrice", "Net price", { ...moneyInput, disabled: form.PricingMode !== "NET", onChange: (e) => set("NetPrice")(e.target.value.replace(/[^\d.]/g, "")), helperText: form.PricingMode !== "NET" ? "Only for net-price items" : errors.NetPrice || "Usually the printed MRP" })}
                        </Box>
                        <Box sx={{ mt: 2.5, p: 2, borderRadius: `${brand.radius.sm}px`, bgcolor: brand.color.bg, border: `1px dashed ${brand.color.lineStrong}`, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
                            <Box>
                                <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: brand.color.inkMuted, mb: 0.5 }}>Customers will see</Typography>
                                {preview.Mrp > 0 ? <PriceTag product={preview} /> : <Typography sx={{ color: brand.color.inkFaint }}>Enter the MRP</Typography>}
                            </Box>
                            {saving > 0 && <Typography variant="body2" sx={{ color: brand.color.success, fontWeight: 600 }}>Customer saves {rupees(saving)}</Typography>}
                        </Box>
                    </Section>

                    <Section title="Delivery" hint="Who pays the delivery for this product? Pickup from the shop is always free.">
                        <ToggleButtonGroup exclusive value={form.FreeShipping ? "FREE" : "CHARGED"} onChange={(_, v) => v && set("FreeShipping")(v === "FREE")}>
                            <ToggleButton value="CHARGED" sx={{ px: 2.5, textTransform: "none", fontWeight: 700, "&.Mui-selected": { bgcolor: brand.color.amberMist, color: brand.color.amberDark } }}>Delivery charged</ToggleButton>
                            <ToggleButton value="FREE" sx={{ px: 2.5, textTransform: "none", fontWeight: 700, "&.Mui-selected": { bgcolor: brand.color.accentMist, color: brand.color.accentDark } }}>Free shipping</ToggleButton>
                        </ToggleButtonGroup>
                        <Typography variant="body2" sx={{ color: brand.color.inkMuted, mt: 1.5 }}>
                            {form.FreeShipping
                                ? "The shop pays. If the same order also has a delivery-charged product, the customer pays the delivery charge once."
                                : "The customer pays the charge for their area (Settings → Delivery), once per order, even on big orders. Good for low-margin books."}
                        </Typography>
                    </Section>

                    <Section title="GST" hint="Prices include GST. The invoice works out the tax from these values.">
                        <Box sx={grid("1fr 1fr")}>
                            <TextField select size="small" label="GST rate *" value={form.GstPercent} onChange={set("GstPercent")} error={Boolean(errors.GstPercent)} helperText={errors.GstPercent || "Printed books are usually 0%. Confirm with your accountant."}>
                                {[0, 5, 12, 18, 28].map((r) => <MenuItem key={r} value={r}>{r}%</MenuItem>)}
                            </TextField>
                            {tf("HsnCode", "HSN code", { onChange: (e) => set("HsnCode")(e.target.value.replace(/\D/g, "").slice(0, 8)), helperText: errors.HsnCode || "4901 books · 4820 notebooks · 9608 pens", slotProps: { htmlInput: { style: { fontFamily: brand.font.mono } } } })}
                        </Box>
                    </Section>

                    <Section title="Stock">
                        <Box sx={grid("1fr 1fr 1fr")}>
                            {isNew ? tf("StockQty", "Opening stock", { type: "number", slotProps: { htmlInput: { min: 0 } } }) : (
                                <Box>
                                    <Typography sx={{ fontSize: 12, color: brand.color.inkMuted }}>In stock now</Typography>
                                    <Typography sx={{ fontSize: 24, fontWeight: 700 }}>{form.StockQty}</Typography>
                                    <Link component={RouterLink} to={`/stock?product=${productId}`} sx={{ fontSize: 12.5 }}>Adjust stock</Link>
                                </Box>
                            )}
                            {tf("LowStockAt", "Alert me at", { type: "number", helperText: errors.LowStockAt || "Shows in “Running low”", slotProps: { htmlInput: { min: 0 } } })}
                            {tf("WeightGrams", "Weight (grams)", { type: "number", helperText: "Optional, for courier" })}
                        </Box>
                    </Section>
                </Box>

                <Box sx={{ display: "grid", gap: 2.5, position: { lg: "sticky" }, top: { lg: 80 } }}>
                    <Section title="Photos" hint={`Your own photos of the item work best. Up to ${MAX_IMAGES}, JPG/PNG/WebP, 3 MB each. The first is the main photo.`}>
                        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1 }}>
                            {form.Images.map((src, i) => (
                                <Box key={i} sx={{ position: "relative", aspectRatio: "3/4", borderRadius: `${brand.radius.xs}px`, overflow: "hidden", border: `${i === 0 ? 2 : 1}px solid ${i === 0 ? brand.color.ink : brand.color.line}`, bgcolor: brand.color.surface }}>
                                    <Box component="img" src={src} alt={`Photo ${i + 1}`} sx={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                    <Box sx={{ position: "absolute", top: 2, right: 2, display: "flex", gap: 0.25 }}>
                                        <Tooltip title={i === 0 ? "Main photo" : "Make main photo"}>
                                            <IconButton size="small" onClick={() => makePrimary(i)} sx={{ bgcolor: "rgba(255,253,248,0.9)", p: 0.4 }} aria-label="Make main photo">
                                                {i === 0 ? <StarRoundedIcon sx={{ fontSize: 16, color: brand.color.amber }} /> : <StarBorderRoundedIcon sx={{ fontSize: 16 }} />}
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Remove">
                                            <IconButton size="small" onClick={() => removeImage(i)} sx={{ bgcolor: "rgba(255,253,248,0.9)", p: 0.4 }} aria-label="Remove photo">
                                                <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
                                            </IconButton>
                                        </Tooltip>
                                    </Box>
                                </Box>
                            ))}
                            {form.Images.length < MAX_IMAGES && (
                                <Box
                                    component="button"
                                    type="button"
                                    onClick={() => fileRef.current?.click()}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDrop={(e) => { e.preventDefault(); addImages(e.dataTransfer.files); }}
                                    sx={{ aspectRatio: "3/4", border: `1.5px dashed ${brand.color.lineStrong}`, borderRadius: `${brand.radius.xs}px`, bgcolor: brand.color.bg, cursor: "pointer", display: "grid", placeItems: "center", color: brand.color.inkMuted, font: "inherit", fontSize: 12, "&:hover": { borderColor: brand.color.ink, color: brand.color.ink } }}
                                >
                                    <Box sx={{ textAlign: "center" }}><AddPhotoAlternateOutlinedIcon /><Box>Add</Box></Box>
                                </Box>
                            )}
                        </Box>
                        <input ref={fileRef} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { addImages(e.target.files); e.target.value = ""; }} />
                        {!form.Images.length && (
                            <Box sx={{ mt: 2 }}>
                                <Typography variant="caption" sx={{ color: brand.color.inkMuted }}>Until you add a photo, the website shows this cover:</Typography>
                                <Box sx={{ width: 120, mt: 1 }}><BookCover product={{ ...preview, Title: form.Title || "Title" }} compact /></Box>
                            </Box>
                        )}
                    </Section>
                    <Section title="On the website">
                        <FormControlLabel control={<Switch checked={form.IsActive} onChange={set("IsActive")} />} label={<Typography variant="body2"><strong>Show on website</strong><br />Hidden items stay in records and invoices.</Typography>} sx={{ alignItems: "flex-start", m: 0, mb: 1.5, "& .MuiSwitch-root": { mt: -0.5 } }} />
                        <FormControlLabel control={<Switch checked={form.IsFeatured} onChange={set("IsFeatured")} />} label={<Typography variant="body2"><strong>Feature on home page</strong></Typography>} sx={{ m: 0 }} />
                    </Section>
                </Box>
            </Box>
        </Box>
    );
}
