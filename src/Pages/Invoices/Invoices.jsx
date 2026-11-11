import { useEffect, useState } from "react";
import { Alert, Box, Button, Skeleton, Typography } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";

import { DataTable, FilterBar, PageHeader, Panel, SelectFilter } from "../../components/Kit/Kit";
import { financialYears, getInvoice, getSettings, listInvoices } from "../../services/admin";
import { rupees } from "../../configurations/format";
import { formatDate } from "../../configurations/shopRules";

export function InvoicesList() {
    const { brand } = useTheme();
    const navigate = useNavigate();
    const [years, setYears] = useState([]);
    const [fy, setFy] = useState(null); // null until the years are loaded; then the newest year (or "" = all)
    const [rows, setRows] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => {
        financialYears()
            .then((list) => {
                setYears(list);
                setFy(list[0] || "");
            })
            .catch((e) => {
                setError(e.message);
                setFy("");
            });
    }, []);
    useEffect(() => {
        if (fy === null) return;
        listInvoices(fy)
            .then(setRows)
            .catch((e) => {
                setError(e.message);
                setRows([]);
            });
    }, [fy]);
    const live = (rows || []).filter((i) => !i.IsCancelled);
    const sum = (k) => live.reduce((n, i) => n + i[k], 0);

    return (
        <>
            <PageHeader title="GST invoices" subtitle="Issued automatically when an order ships or is handed over, and when a request is paid." />
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Panel pad={false}>
                <FilterBar inCard>
                <SelectFilter label="Financial year" value={fy ?? ""} onChange={setFy} options={[["", "All years"], ...years.map((y) => [y, `20${y.replace("-", "–20")}`])]} width={190} />
                {rows && (
                    <Typography variant="body2" sx={{ color: brand.color.inkMuted }}>
                        {live.length} invoices · taxable {rupees(sum("TaxableTotal"))} · GST {rupees(sum("CgstTotal") + sum("SgstTotal") + sum("IgstTotal"))} · total {rupees(sum("GrandTotal"))}
                    </Typography>
                )}
            </FilterBar>
                <DataTable
                    loading={!rows}
                    rows={rows || []}
                    onRow={(i) => navigate(`/invoices/${i.InvoiceId}`)}
                    empty="No invoices yet."
                    columns={[
                        { key: "n", label: "Invoice no.", render: (i) => <Box sx={{ fontFamily: brand.font.mono, fontSize: 13, textDecoration: i.IsCancelled ? "line-through" : "none" }}>{i.InvoiceNo}</Box> },
                        { key: "d", label: "Date", render: (i) => formatDate(i.IssuedOn) },
                        { key: "b", label: "Buyer", render: (i) => <Box>{i.BuyerName}<Box sx={{ fontSize: 12, color: brand.color.inkMuted }}>{i.SourceNo}{i.BuyerGstin ? ` · ${i.BuyerGstin}` : ""}</Box></Box> },
                        { key: "p", label: "Supply", render: (i) => <Box sx={{ fontSize: 13 }}>{i.PlaceOfSupply}<Box sx={{ fontSize: 11.5, color: brand.color.inkMuted }}>{i.IsInterState ? "IGST" : "CGST + SGST"}</Box></Box> },
                        { key: "t", label: "Taxable", align: "right", render: (i) => rupees(i.TaxableTotal) },
                        { key: "g", label: "GST", align: "right", render: (i) => rupees(i.CgstTotal + i.SgstTotal + i.IgstTotal) },
                        { key: "a", label: "Total", align: "right", render: (i) => <strong>{rupees(i.GrandTotal)}</strong> },
                    ]}
                />
            </Panel>
        </>
    );
}

// Indian-style amount in words (for the invoice footer).
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const two = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`);
const three = (n) => (n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${two(n % 100)}` : ""}` : two(n));
export const inWords = (amount) => {
    const rupeesPart = Math.floor(amount);
    const paise = Math.round((amount - rupeesPart) * 100);
    const parts = [];
    let n = rupeesPart;
    const crore = Math.floor(n / 10000000); n %= 10000000;
    const lakh = Math.floor(n / 100000); n %= 100000;
    const thousand = Math.floor(n / 1000); n %= 1000;
    if (crore) parts.push(`${three(crore)} Crore`);
    if (lakh) parts.push(`${two(lakh)} Lakh`);
    if (thousand) parts.push(`${two(thousand)} Thousand`);
    if (n) parts.push(three(n));
    return `Rupees ${parts.join(" ") || "Zero"}${paise ? ` and ${two(paise)} Paise` : ""} Only`;
};

export function InvoiceView() {
    const { brand } = useTheme();
    const { invoiceId } = useParams();
    const [inv, setInv] = useState(null);
    const [shop, setShop] = useState({});
    const [error, setError] = useState("");
    useEffect(() => {
        getInvoice(invoiceId).then(setInv).catch((e) => setError(e.message));
        getSettings().then((d) => setShop(d.settings));
    }, [invoiceId]);
    if (error) return <Alert severity="error">{error}</Alert>;
    if (!inv) return <Skeleton variant="rounded" height={500} />;

    const th = { p: "7px 8px", fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", borderBottom: "1.5px solid #0E1116", textAlign: "right", whiteSpace: "nowrap" };
    const td = { p: "7px 8px", fontSize: 12.5, borderBottom: "1px solid #E6E8EC", textAlign: "right", verticalAlign: "top" };

    return (
        <>
            <Box className="no-print" sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, mb: 2, flexWrap: "wrap" }}>
                <Button component={RouterLink} to="/invoices" startIcon={<ArrowBackRoundedIcon />} size="small" sx={{ color: brand.color.inkSoft }}>Invoices</Button>
                <Button variant="contained" startIcon={<PrintOutlinedIcon />} onClick={() => window.print()}>Print / save as PDF</Button>
            </Box>
            {!inv.SellerGstin && <Alert className="no-print" severity="warning" sx={{ mb: 2 }}>The shop's GSTIN is empty. Add it in Settings → GST & invoices before giving invoices to customers.</Alert>}

            {/* A4 sheet */}
            <Box id="invoice-sheet" sx={{ bgcolor: "#fff", color: "#0E1116", maxWidth: 820, mx: "auto", p: { xs: 2.5, sm: 5 }, border: `1px solid ${brand.color.line}`, boxShadow: brand.shadow.card, fontFamily: brand.font.body }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 3, flexWrap: "wrap", pb: 2.5, borderBottom: "2px solid #0E1116" }}>
                    <Box>
                        <Typography sx={{ fontFamily: brand.font.display, fontWeight: 700, fontSize: 24 }}>{inv.SellerName}</Typography>
                        <Typography sx={{ fontSize: 12.5, maxWidth: 360, mt: 0.5 }}>{inv.SellerAddress}</Typography>
                        <Typography sx={{ fontSize: 12.5, mt: 0.5 }}>GSTIN: <strong style={{ fontFamily: brand.font.mono }}>{inv.SellerGstin || "—"}</strong> · State: {inv.SellerState} ({inv.SellerStateCode})</Typography>
                        {shop["shop.phone"] && <Typography sx={{ fontSize: 12.5 }}>{[shop["shop.phone"], shop["shop.email"]].filter(Boolean).join(" · ")}</Typography>}
                    </Box>
                    <Box sx={{ textAlign: { sm: "right" } }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.16em" }}>TAX INVOICE</Typography>
                        <Typography sx={{ fontFamily: brand.font.mono, fontSize: 15, mt: 0.75 }}>{inv.InvoiceNo}</Typography>
                        <Typography sx={{ fontSize: 12.5 }}>Date: {formatDate(inv.IssuedOn)}</Typography>
                        <Typography sx={{ fontSize: 12.5 }}>Ref: {inv.SourceNo}</Typography>
                        {inv.IsCancelled && <Typography sx={{ mt: 1, color: brand.color.danger, fontWeight: 700 }}>CANCELLED</Typography>}
                    </Box>
                </Box>

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 3, py: 2.5 }}>
                    <Box>
                        <Typography sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.1em", color: "#6B7280" }}>BILL TO</Typography>
                        <Typography sx={{ fontWeight: 700, mt: 0.5 }}>{inv.BuyerName}</Typography>
                        {inv.BuyerAddress && <Typography sx={{ fontSize: 12.5 }}>{inv.BuyerAddress}</Typography>}
                        {inv.BuyerMobile && <Typography sx={{ fontSize: 12.5 }}>+91 {inv.BuyerMobile}</Typography>}
                        {inv.BuyerGstin && <Typography sx={{ fontSize: 12.5 }}>GSTIN: <span style={{ fontFamily: brand.font.mono }}>{inv.BuyerGstin}</span></Typography>}
                    </Box>
                    <Box sx={{ textAlign: { sm: "right" } }}>
                        <Typography sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.1em", color: "#6B7280" }}>PLACE OF SUPPLY</Typography>
                        <Typography sx={{ fontWeight: 700, mt: 0.5 }}>{inv.PlaceOfSupply}</Typography>
                        <Typography sx={{ fontSize: 12.5 }}>{inv.IsInterState ? "Inter-state supply (IGST)" : "Intra-state supply (CGST + SGST)"}</Typography>
                    </Box>
                </Box>

                <Box sx={{ overflowX: "auto" }}>
                    <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
                        <thead>
                            <tr>
                                <Box component="th" sx={{ ...th, textAlign: "left" }}>#</Box>
                                <Box component="th" sx={{ ...th, textAlign: "left" }}>Item</Box>
                                <Box component="th" sx={th}>HSN</Box>
                                <Box component="th" sx={th}>Qty</Box>
                                <Box component="th" sx={th}>Rate</Box>
                                <Box component="th" sx={th}>Taxable</Box>
                                <Box component="th" sx={th}>GST</Box>
                                {inv.IsInterState ? <Box component="th" sx={th}>IGST</Box> : <><Box component="th" sx={th}>CGST</Box><Box component="th" sx={th}>SGST</Box></>}
                                <Box component="th" sx={th}>Amount</Box>
                            </tr>
                        </thead>
                        <tbody>
                            {inv.Lines.map((l) => (
                                <tr key={l.LineNumber}>
                                    <Box component="td" sx={{ ...td, textAlign: "left" }}>{l.LineNumber}</Box>
                                    <Box component="td" sx={{ ...td, textAlign: "left" }}>{l.Description}</Box>
                                    <Box component="td" sx={{ ...td, fontFamily: brand.font.mono, fontSize: 11.5 }}>{l.HsnCode || "–"}</Box>
                                    <Box component="td" sx={td}>{l.Qty}</Box>
                                    <Box component="td" sx={td}>{rupees(l.UnitPrice)}</Box>
                                    <Box component="td" sx={td}>{rupees(l.TaxableValue)}</Box>
                                    <Box component="td" sx={td}>{l.GstPercent}%</Box>
                                    {inv.IsInterState ? <Box component="td" sx={td}>{rupees(l.Igst)}</Box> : <><Box component="td" sx={td}>{rupees(l.Cgst)}</Box><Box component="td" sx={td}>{rupees(l.Sgst)}</Box></>}
                                    <Box component="td" sx={{ ...td, fontWeight: 600 }}>{rupees(l.LineTotal)}</Box>
                                </tr>
                            ))}
                        </tbody>
                    </Box>
                </Box>

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 280px" }, gap: 3, mt: 2.5 }}>
                    <Box sx={{ fontSize: 12.5 }}>
                        <Typography sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.1em", color: "#6B7280" }}>AMOUNT IN WORDS</Typography>
                        <Typography sx={{ fontSize: 13, mt: 0.5, fontStyle: "italic" }}>{inWords(inv.GrandTotal)}</Typography>
                        {shop["payment.bankAccount"] && (
                            <Box sx={{ mt: 2, fontSize: 12.5, lineHeight: 1.6 }}>
                                <Typography sx={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.1em", color: "#6B7280" }}>BANK DETAILS</Typography>
                                {shop["payment.bankName"]} · A/c <span style={{ fontFamily: brand.font.mono }}>{shop["payment.bankAccount"]}</span> · IFSC <span style={{ fontFamily: brand.font.mono }}>{shop["payment.bankIfsc"]}</span>
                            </Box>
                        )}
                        <Typography sx={{ fontSize: 11.5, color: "#6B7280", mt: 2 }}>Prices are inclusive of GST. This is a computer-generated invoice.</Typography>
                    </Box>
                    <Box sx={{ fontSize: 13, display: "grid", gap: 0.5 }}>
                        <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>Taxable value</span><span>{rupees(inv.TaxableTotal)}</span></Box>
                        {inv.IsInterState ? <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>IGST</span><span>{rupees(inv.IgstTotal)}</span></Box> : <><Box sx={{ display: "flex", justifyContent: "space-between" }}><span>CGST</span><span>{rupees(inv.CgstTotal)}</span></Box><Box sx={{ display: "flex", justifyContent: "space-between" }}><span>SGST</span><span>{rupees(inv.SgstTotal)}</span></Box></>}
                        {inv.ShippingCharge > 0 && <Box sx={{ display: "flex", justifyContent: "space-between" }}><span>Delivery charges</span><span>{rupees(inv.ShippingCharge)}</span></Box>}
                        <Box sx={{ display: "flex", justifyContent: "space-between", pt: 1, mt: 0.5, borderTop: "2px solid #0E1116", fontWeight: 700, fontSize: 16 }}><span>Total</span><span>{rupees(inv.GrandTotal)}</span></Box>
                    </Box>
                </Box>
                <Box sx={{ mt: 6, display: "flex", justifyContent: "flex-end" }}>
                    <Box sx={{ textAlign: "center", fontSize: 12 }}>
                        <Box sx={{ width: 180, borderTop: "1px solid #0E1116", pt: 0.75 }}>For {inv.SellerName}</Box>
                        <Box sx={{ color: "#6B7280" }}>Authorised signatory</Box>
                    </Box>
                </Box>
            </Box>
        </>
    );
}
