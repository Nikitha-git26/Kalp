# Kalp

Kalp is a minimalist jewellery and gifting brand for the moments that matter. Choose a delicate piece of jewellery, a handwritten letter, a bouquet of flowers, or all three together, and add your own note for someone you love. We pack every order with care and deliver across India.

This folder is the Kalp online store. It's built with Next.js and Tailwind CSS, stores data in Supabase, takes payments through Razorpay, sends emails with Resend, and goes online through Netlify (free plan).

---

## What the site does

**For shoppers**
- Home page with gift boxes (combos), jewellery by type, gift add-ons and Instagram link
- Shop page with filters: rings, earrings, necklaces, bracelets
- Gift add-ons: handwritten letter (₹199), fresh bouquet (₹500, Bengaluru PIN codes only), dried bouquet (₹1,000, all India)
- "Write a note for your loved one" (up to 300 characters) and "Write the letter for me" with an occasion, on product pages and in the bag
- Checkout: buyer details, "This is a gift" with recipient details and address, optional delivery date
- Shipping ₹99, free from ₹999
- Payment by UPI and card through Razorpay. Every payment is checked with Razorpay on the server before an order is marked as paid.
- Or "Pay by UPI QR": the customer pays your UPI QR or UPI ID directly and enters their 12-digit transaction ID (UTR). You check your bank and mark the order paid. Each option can be switched on or off from the admin page.
- Confirmation email to the customer, and a new-order email to you
- About, Contact (WhatsApp and Instagram), Shipping, Returns & Refunds, Privacy and Terms pages

**For you (`/admin`)**
- See orders, mark them shipped with a tracking number (the customer gets an email), and mark them delivered or cancelled
- Add, edit, delete or save products as drafts, with photos from your phone (compressed automatically), prices and stock
- Stock goes down when orders are paid, sold-out items show "Out of stock", and you get an email when stock is low
- Create and edit gift boxes. The page suggests a price about 10% below the items bought separately.
- Add or remove the PIN codes where fresh flowers can be delivered
- Check UPI QR payments and mark them paid; upload your UPI QR; switch Razorpay and UPI QR on or off

**Settings that live in code** (change them in [lib/config.ts](lib/config.ts)): contact details, shipping fee, free-shipping amount, occasions list.

---

## Part 1: Create your accounts

Do these once. Keep a notepad open: you'll copy several keys into a file in Part 2.

> ⚠️ Keys marked **SECRET** must never be shared, posted, or sent in chat. They only go in `.env.local` on your laptop and in Netlify's settings.

### 1. Supabase (database, photos and admin login)

1. Go to <https://supabase.com>, sign up with **kalpstudioo@gmail.com** and create a **New project**.
   - Name: `kalp`. Choose a strong database password and save it somewhere safe.
   - Region: **South Asia (Mumbai)**.
2. When the project is ready, open **SQL Editor → New query**. Open the file [supabase/schema.sql](supabase/schema.sql) from this project, copy everything, paste it in, and press **Run**. You should see "Success". This creates your tables, photo storage and sample products.
   Then do the same with [supabase/002_stock.sql](supabase/002_stock.sql) (**New query**, paste, **Run**). This adds stock tracking. Then do the same with [supabase/003_upi_qr.sql](supabase/003_upi_qr.sql), which adds "Pay by UPI QR" and the payment switches.
   Already ran the earlier files? Just run the ones you haven't run yet, in order. All of them are safe to run again.
3. Open **Project Settings → API Keys** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (older dashboards call this the `anon` key)
   - **Secret key** → `SUPABASE_SECRET_KEY` (**SECRET**; older dashboards call this the `service_role` key)
4. Create your admin login: **Authentication → Users → Add user → Create new user**. Enter `kalpstudioo@gmail.com` and a strong password, and tick **Auto Confirm User**.
5. Stop strangers from signing up: **Authentication → Sign In / Providers** → turn **off** "Allow new users to sign up" → Save. (Even if someone did sign up, only `ADMIN_EMAIL` can open the admin pages.)

### 2. Resend (order emails)

1. Go to <https://resend.com> and sign up with **kalpstudioo@gmail.com**.
2. Open **API Keys → Create API Key**, name it `kalp`, choose "Sending access", and copy it → `RESEND_API_KEY` (**SECRET**).

> 📧 **Important:** until you own a domain (like `kalpstudioo.in`) and verify it in Resend, Resend will only deliver emails to **your own Resend email address**. So new-order emails to you will work, but **customer confirmation emails won't reach customers yet**.
> When you buy a domain (about ₹800–1,000 a year): in Resend, open **Domains → Add domain**, add the DNS records it shows, then set `EMAIL_FROM` to something like `Kalp Studioo <orders@kalpstudioo.in>`. You can connect the same domain to Netlify so your site lives at that address too.

### 3. Razorpay (payments)

1. Go to <https://razorpay.com> and sign up as a business: **Individual / Sole proprietorship**, name **Nikitha**, Bengaluru.
2. Start in **Test Mode** (toggle at the top of the dashboard). Open **Account & Settings → API Keys → Generate Test Key** and copy:
   - **Key Id** → `RAZORPAY_KEY_ID`
   - **Key Secret** → `RAZORPAY_KEY_SECRET` (**SECRET**; it is only shown once)
3. The webhook is set up in Part 3, after the site is online.
4. To go live, Razorpay needs KYC (PAN, bank account, address proof) and checks your website. Give them your site address and these pages:
   - `/terms`, `/privacy-policy`, `/returns` (refunds and cancellations), `/shipping-policy`, `/contact`

   After approval, switch to **Live Mode**, generate **Live** keys, and replace the test keys in Netlify (Part 3, step 7).

### 4. GitHub and Netlify (putting the site online)

1. Your code is on GitHub: <https://github.com/Nikitha-git26/Kalp>.
2. Go to <https://app.netlify.com/signup> and choose **Sign up with GitHub**, using the same GitHub account. Pick the **Free** plan. No card is needed.

> 💡 **About Netlify's free plan:** you get **300 credits a month**. It's a hard limit: if the credits run out, **your site is paused until the next month starts**. A small shop normally stays well inside it. See [Staying within Netlify's free credits](#staying-within-netlifys-free-credits) below.

---

## Part 2: Run the site on your laptop

You need **Node.js** (already installed on your laptop) and the project folder `C:\Users\nikitha lama\Projects\Kalp`.

1. Open the project folder in **VS Code**, then open a terminal (**Terminal → New Terminal**).
2. Install the building blocks (only the first time, and after updates):
   ```
   npm install
   ```
3. Make your private settings file: copy `.env.example` and name the copy `.env.local`:
   ```
   copy .env.example .env.local
   ```
   Open `.env.local` and paste in the keys from Part 1. Leave `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
   `.env.local` is never uploaded to GitHub.
4. Start the site:
   ```
   npm run dev
   ```
   Open <http://localhost:3000> in your browser. The admin page is <http://localhost:3000/admin>.
   To stop the site, click in the terminal and press **Ctrl + C**.

### Try a test payment

With Razorpay **test** keys, no real money moves. At checkout:
- **UPI:** enter `success@razorpay` to simulate a successful payment, or `failure@razorpay` for a failed one.
- **Card:** use one of the test cards listed in Razorpay's docs ("Test card details"), any future expiry date, any CVV, and any OTP.

After paying, you should see the thank-you page. The order then appears in `/admin`, and you'll get the new-order email.

---

## Part 3: Put the site online (Netlify)

1. In Netlify, click **Add new project → Import an existing project → GitHub**. Allow Netlify to see your repositories, then pick **Kalp**.
2. Netlify reads the settings from the project's `netlify.toml` file, so leave the build settings as they are.
3. Click **Add environment variables → Import from a .env file**, and paste the whole contents of your `.env.local`. For now, set `NEXT_PUBLIC_SITE_URL` to `https://kalpstudioo.netlify.app` (step 5 makes this your address).
4. Click **Deploy** and wait for it to finish (3–5 minutes).
5. Give the site a nice free address: **Project configuration → General → Change project name** → type `kalpstudioo` → Save. Your shop is now at `https://kalpstudioo.netlify.app`.
   - If that name is taken, choose another, then update `NEXT_PUBLIC_SITE_URL` under **Project configuration → Environment variables** and redeploy (**Deploys → Trigger deploy → Deploy project**).
6. **Set up the Razorpay webhook** (this confirms orders even if a customer closes the page right after paying):
   - Razorpay → **Account & Settings → Webhooks → Add New Webhook**
   - Webhook URL: `https://kalpstudioo.netlify.app/api/razorpay/webhook`
   - Secret: make up a long random password, and add the same text in Netlify as the environment variable `RAZORPAY_WEBHOOK_SECRET`
   - Active events: tick **payment.captured** and **order.paid**
   - Save, then redeploy in Netlify (**Deploys → Trigger deploy → Deploy project**) so it picks up the new secret.
   - Do this once in Test Mode and again in Live Mode, because each mode has its own webhooks.
7. In Supabase → **Authentication → URL Configuration**, set **Site URL** to `https://kalpstudioo.netlify.app`.
8. Make a test order on the live site with test keys. When everything works, change the Razorpay keys in Netlify to your **Live** keys, add a Live-mode webhook, and redeploy.

From now on, every change pushed to GitHub's `main` branch goes online automatically.

### Staying within Netlify's free credits

Netlify counts usage in credits (300 free each month). At the time of writing:

| What | Cost |
| --- | --- |
| Each time a code update goes live (a "production deploy") | 15 credits |
| Every 1 GB of pages and photos sent to visitors | 20 credits |
| Every 10,000 page visits and requests | 2 credits |
| Server work (checkout, admin, pages being refreshed) | 10 credits per GB-hour, which is very little for a small shop |

**Tips**
- **Admin changes are free.** Adding products, photos, prices, stock and orders never uses deploy credits. Only code updates do.
- **Bundle code updates together** so they go live in one deploy rather than many.
- **Check your usage** in Netlify under **Team settings → Usage & billing**, and turn on usage email alerts there.
- If the shop grows beyond the free plan, Netlify's **Personal** plan is $9 a month for 1,000 credits.

> Supabase's free plan **pauses a project after about a week with no activity**. A shop with regular visitors stays awake. If yours is paused, open the Supabase dashboard and press **Restore project**.

---

## Using the admin page

Go to `/admin` and log in with the email and password from Part 1.

- **Orders**: new paid orders appear under **To pack**. Open one to see the items, the note, the buyer, and the recipient's address. When you send it, enter the courier and tracking number and press **Mark as shipped** (the customer is emailed). Later, press **Mark delivered**. **Unpaid / abandoned** lists checkouts where payment was never completed. You can ignore those.
- **Payments** (switch options on and off, and set up UPI QR):
  1. In your UPI app (PhonePe, GPay…), open **Receive money / My QR** and take a screenshot of your QR code.
  2. In `/admin` → **Payments**, tap **Choose from gallery** and pick the screenshot. Check that your UPI ID (8838491590@ibl) and name are right.
  3. Turn on **Pay by UPI QR** and tap **Save payment settings**. Customers now see it at checkout.
  4. Use the **Razorpay** switch to turn Razorpay on or off. If both are off, customers can't check out, so keep at least one on.
- **Checking UPI QR payments**:
  1. When a customer pays by UPI QR and enters their UTR, you get an email: "New order … Payment pending – check bank". Their pieces are held for them.
  2. Open the order from the email, or from **Orders → Check UPI payment** (it shows a count).
  3. In your bank or UPI app, look for the exact amount and the 12-digit UTR shown on the order.
  4. Found it? Tap **Mark as paid**. The order moves to **To pack**, and the customer gets their confirmation email only now.
  5. Not there? Tap **Payment not received: cancel order**. The pieces go back into stock. Let the customer know on WhatsApp.
- **Cancelling**: "Cancel order" only changes the status. Refund the money yourself in Razorpay → **Transactions → Payments → Refund**.
- **Products** (works well on your phone):
  - **+ Add product**: add photos, name, category, price, stock quantity and description, then tap **Publish** (shows in the shop) or **Save draft** (hidden until you're ready). A published product can be hidden again with **Unpublish**.
  - **Photos**: **Choose from gallery** or **Take a photo**. Photos are shrunk automatically before uploading. The ★ **Main photo** is shown first. Tap **Make main** on another photo to swap, use ← → to change the order, and **Remove** to delete one. Remember to tap **Save** afterwards.
  - **Stock**: each sale lowers the stock by itself. At 0 the product shows **Out of stock** (still visible, but it can't be added to the bag). Leave stock empty for things you make to order, like letters. You get a "Low stock" email when something drops to 2 or below.
  - **Quick changes from the list**: use − / + to correct the stock, and the **In stock / Out of stock** switch to mark something out of stock by hand (for example while you restock), whatever the number says.
  - **Filters** at the top: Published, Drafts, Low stock and Out of stock.
  - **Fresh flowers**: for bouquets, tick "deliver only to my PIN codes".
- **How stock is protected at checkout**: when a shopper taps **Pay**, their pieces are held for 20 minutes. If they pay, the stock stays taken. If they don't, it goes back automatically. So two people can never buy the last piece. If you cancel a paid order, its pieces go back into stock.
- **Gift boxes**: tick the products inside, then press **Use suggested** for a price about 10% below the items' total, or type your own.
- **PIN codes**: `560` covers every Bengaluru PIN starting with 560. Add single PINs like `562149` (Bagaluru) for nearby areas.

Changes show on the shop right away.

---

## For developers

- Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, TypeScript
- `lib/catalog.ts`: cached shop data (`"use cache"`, tag `catalog`), refreshed by admin server actions with `updateTag`
- `lib/orders.ts`: server-side pricing, order creation and payment confirmation (signature check, plus fetching the payment from Razorpay to compare order ID, amount and capture status)
- Stock (`supabase/002_stock.sql`): `reserve_order_stock` holds stock atomically (row locks) when checkout starts, `release_expired_reservations` returns holds older than 20 minutes, `commit_order_stock` keeps the hold on payment (or takes stock if the hold expired, flagging oversells), and `release_order_stock` restocks cancelled orders. These functions are callable only with the secret key.
- `app/api/checkout`, `app/api/checkout/verify`, `app/api/razorpay/webhook`: payment endpoints
- `app/admin`: admin UI. `proxy.ts` refreshes the Supabase session. Access is limited to `ADMIN_EMAIL`.
- Row level security: the public key can only read active products, combos and PIN codes. Orders and all writes use the secret key on the server.
- Commands: `npm run dev`, `npm run build`, `npm run lint`
- Hosting: Netlify with its OpenNext-based Next.js adapter (zero-config; `netlify.toml` pins the build command and Node 22). `netlify build --offline` currently fails on Windows only (a path bug in the edge-function bundler) but succeeds on Linux, which is what Netlify uses.
