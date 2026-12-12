import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import AdminShell from "./components/Shell/AdminShell";
import SignIn from "./Pages/SignIn/SignIn";
import Dashboard from "./Pages/Dashboard/Dashboard";
import Products from "./Pages/Products/Products";
import ProductEditor from "./Pages/Products/ProductEditor";
import Categories from "./Pages/Catalogue/Categories";
import Stock from "./Pages/Catalogue/Stock";
import { OrderDetail, OrdersList } from "./Pages/Orders/Orders";
import { RequestDetail, RequestsList } from "./Pages/Requests/Requests";
import { CustomerDetail, CustomersList } from "./Pages/Customers/Customers";
import { InvoiceView, InvoicesList } from "./Pages/Invoices/Invoices";
import Reports from "./Pages/Reports/Reports";
import Settings from "./Pages/Settings/Settings";
import HomePage from "./Pages/HomePage/HomePage";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<SignIn />} />
                <Route element={<AdminShell />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/orders" element={<OrdersList />} />
                    <Route path="/orders/:orderId" element={<OrderDetail />} />
                    <Route path="/requests" element={<RequestsList />} />
                    <Route path="/requests/:requestId" element={<RequestDetail />} />
                    <Route path="/customers" element={<CustomersList />} />
                    <Route path="/customers/:customerId" element={<CustomerDetail />} />
                    <Route path="/invoices" element={<InvoicesList />} />
                    <Route path="/invoices/:invoiceId" element={<InvoiceView />} />
                    <Route path="/products" element={<Products />} />
                    <Route path="/products/new" element={<ProductEditor key="new" />} />
                    <Route path="/products/:productId" element={<ProductEditor />} />
                    <Route path="/categories" element={<Categories />} />
                    <Route path="/stock" element={<Stock />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/home-page" element={<HomePage />} />
                    <Route path="/settings" element={<Settings />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
