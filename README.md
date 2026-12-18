# kiran book center admin ui

# V0.1.21
- Products: after adding or editing a product the Products list opens afresh, with "Product added: <title>" or "Product updated: <title>"
- Messages now show at the bottom right instead of the bottom middle: green when something worked (saved, added), red when it failed (a product that could not be saved, the "On site" switch failing)

# V0.1.20
- Product form: the web link box is removed, ISBN is marked optional, and Delivery has a choice: Delivery charged or Free shipping
- Quotes: enter the MRP and a discount for each title, or one discount for all; the price, amount and customer saving are worked out
- Settings: "Free above" is removed from the delivery charges
- Product list and orders show the author and publisher
- Needs admin API V0.1.19

# V0.1.19
- Settings: switch for online payment (Razorpay)
- Order page: a message while the online payment is not completed, and Record refund on orders cancelled after payment
- Needs admin API V0.1.18

# V0.1.18
- Orders: "Customer says paid" in the list, and a message with the UPI reference on the order page
- Record payment on an order opens with the customer's UPI reference filled in
- Needs admin API V0.1.17

# V0.1.17
- Settings: the UPI section explains that customers get a QR code made from the UPI ID

# V0.1.16
- Categories: any category can be deleted in one step; the delete box names the sub-categories that go with it and the home page shelf that will stop showing

# V0.1.15
- Products: any product can be deleted, even one already ordered; past orders, invoices and reports stay as they are
- Categories: the delete box asks what to do with the products inside: delete them too, or move them to another category

# V0.1.14
- Products: red trash icon on each row, always asks for confirmation; products in an order or customer request can only be hidden
- Products: the Category filter now lists sub-categories too
- Categories: the item count opens the products inside, and the delete confirmation lists them by name

# V0.1.13
- Categories: a category that still has products can now be deleted; the confirmation asks where to move them and whether to hide them on the website (on by default for a hidden category)
- The confirmation names the sub-categories that must be deleted or moved first

# V0.1.12
- Categories: small red trash icon next to the edit icon on each row; always asks for confirmation before deleting, and shows the reason if the category can't be deleted yet

# V0.1.11
- Live updates: every 20 seconds (and on returning to the tab) the admin checks for changes; the bell, sidebar counts, Dashboard, Orders and Requests lists and open order or request pages update without a reload
- A pop-up tells the owner when a customer does something (e.g. rajesh sent a new request · REQ-000110) with an Open button
- What the owner is typing in a quote or payment form stays as it is when the page updates

# V0.1.10
- Quote editor: price each is before GST; the summary shows Items (before GST), GST, Delivery and Quote total
- Revising an older quote shows its prices without GST
- Request page quote summary shows the GST line

# V0.1.9
- Dashboard Latest sales lists shop orders and paid quotes together, tagged Shop or Quote; sales figures include paid quotes
- Payments due tile points to customers who say they've paid
- Request page shows how the customer chose to pay and, when they say they've paid, their method and reference; Record payment starts with those filled in
- Requests list shows Customer says paid
- Reports payment split names quote payments (Quotes · UPI, bank transfer, cash)

# V0.1.8
- Fixed: going back from a request to the requests list crashed the admin (blank screen until reload); the "Asked for" column now uses the list's first title and item count
- Fixed: the same crash on a customer's page for customers with a book request
- If one screen ever runs into a problem, only that screen shows a short message with a Reload button; the menu and other screens keep working

# V0.1.7
- Home page screen now has two tabs: Hero books and Shelves
- Shelves: add up to 8 rows of products for the home page, reorder them, switch them off or delete them
- Each shelf fills itself from a category, bestsellers (last 30 days), new arrivals, offers, featured products or a price limit, with its own order, number of products and out-of-stock choice
- Live preview of each shelf's covers and how many products match, with a note when a shelf has nothing to show

# V0.1.6
- Pickup orders and requests: status reads "Collected from the shop" instead of "Picked up", and the final button is now "Mark as collected" instead of "Handed over"

# V0.1.5
- Removed the "View your store" shortcut from the sidebar, the "View website" button on the Home page screen and the "View store" link on the sign-in page

# V0.1.4
- New Home page screen (Store → Home page): pick up to 3 products for the website's home page hero
- For each hero product, choose which of its photos to show (main photo by default)
- Reorder or clear hero slots, with a live preview of the website's left, centre and right covers

# V0.1.3
- kiran book center admin ui created
- Owner sign-in with lockout after repeated wrong passwords
- Dashboard: today's orders, sales this month, orders to confirm, payments pending, low stock, last 14 days of sales, top sellers

# V0.1.2
- Products: add and edit books, stationery, notebooks and school kits with photos, MRP, discount or net price, GST % and HSN
- Categories: two levels, reorder, show or hide on the website
- Stock: restock, damage and correction with a full stock history

# V0.1.1
- Orders: confirm, pack, ship with courier and tracking, deliver or hand over for pickup, cancel with stock returned, record payments
- Book requests and school/college enquiries: review, send a quote per line, reject, record payment, dispatch
- Customers: order and request history, reset password, block or unblock
- GST invoices: issued automatically when goods leave the shop, numbered per financial year, printable

# V0.1.0
- Reports: sales, categories, best sellers, payment split and GST summary for any date range
- Settings: shop details, GSTIN, bank and UPI details, payment and pickup switches, delivery charges by zone and local pincodes
- Ivory and oxblood theme, responsive on phone, tablet and desktop
