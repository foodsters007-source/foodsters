# Foodsters: setup guide (about 45 minutes)

Accounts you'll set up, all free with no card: **Supabase** (database), **Brevo** (emails the 6-digit login codes) and **GitHub** (hosts the app).

---

## Step 1: Create the database (Supabase)

1. Go to **supabase.com** and click **Start your project**. Sign up with GitHub or email.
2. Click **New project**:
   - Name: `foodsters`
   - Database password: click **Generate**, then save it somewhere safe
   - Region: **South Asia (Mumbai)**
   - Click **Create new project** and wait about 2 minutes.
3. In the left menu, open **SQL Editor** and click **New query**.
4. Open the file `supabase/schema.sql` from this folder, copy all of it, paste it in and click **Run**. You should see "Success".
5. Click the **Connect** button at the top of your project and copy two things:
   - **Project URL** (looks like `https://abcd1234.supabase.co`). You can also build it from your browser's address bar: `supabase.com/dashboard/project/abcd1234` → `https://abcd1234.supabase.co`
   - **Publishable key** (starts with `sb_publishable_...`), also under **Project Settings → API Keys**. If you only see a "Create new API keys" button, click it first. An older-style "anon public" key starting with `eyJ...` works too.
6. Open `config.js` in Notepad and paste them in place of `https://YOUR-PROJECT.supabase.co` and `YOUR-ANON-PUBLIC-KEY`. Save.

## Step 2: Set up the login-code emails (Brevo)

Supabase creates the 6-digit code; Brevo delivers it to the teacher's inbox.

1. Go to **brevo.com** and sign up for the free plan.
2. Add and verify a sender email under **Senders, Domains & Dedicated IPs → Senders**. It can be your school email or a new Gmail such as `foodsters.canteen@gmail.com`.
3. Open **SMTP & API → SMTP** and click **Generate a new SMTP key**. Note down:
   - SMTP server `smtp-relay.brevo.com`, port `587`
   - Login (shown on that page)
   - The SMTP key (this is the password)
4. In Supabase, go to **Authentication → Emails → SMTP Settings** and turn on **Enable custom SMTP**:
   - Sender email: the one you verified in Brevo
   - Sender name: `Foodsters`
   - Host `smtp-relay.brevo.com`, Port `587`, Username = Brevo login, Password = SMTP key
   - Click **Save**.
5. **Make the email send a code instead of a link.** Still in **Authentication → Emails**, open the **Templates** tab and edit two templates, **Magic Link** and **Confirm signup**. For each, set:
   - Subject: `Your Foodsters code`
   - Body (replace everything):
     ```html
     <h2>Your Foodsters sign-in code</h2>
     <p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
     <p>Type this code in the Foodsters app. It expires in 1 hour.</p>
     ```
   - Click **Save**.
6. Email sign-in is on by default, so there's nothing else to change. (The app accepts codes of any length Supabase sends.)

## Step 3: Put the app online (GitHub Pages)

1. Go to **github.com**, sign in and click **New repository**. Name it `foodsters`, choose **Public**, click **Create repository**.
2. On the new repository page, click **uploading an existing file**.
3. Drag in everything inside this folder: `index.html`, `app.js`, `config.js`, `styles.css`, `manifest.json`, `sw.js`, `menu-template.xlsx`, and the `icons` and `supabase` folders. Click **Commit changes**.
4. Open **Settings → Pages**. Under "Branch", choose **main** and **/(root)**, then click **Save**.
5. Wait 1–2 minutes. Your app link appears at the top of that page, like `https://YOUR-GITHUB-NAME.github.io/foodsters/`

> Prefer Vercel, like the INSPIRE book? Skip steps 4–5: in Vercel click **Add New → Project**, import the `foodsters` repository, and click **Deploy** (no settings to change).

## Step 4: Make yourself admin

1. Open your app link on your phone, enter your email and type the 6-digit code you receive. Enter your name.
2. In Supabase **SQL Editor**, run this with your own email:
   ```sql
   update profiles set role = 'admin' where email = 'your.email@school.com';
   ```
3. Reload the app. You'll now see **Admin** with the Items, Spots, Settings and People tabs. Use the dropdown at the top to switch between Admin, Canteen view and Order food.

## Step 5: Fill in the canteen details

- **Items tab:** tap **Download template**, fill in the vendor's Excel sheet (Item, Price, Category) and upload it. Spots can go on the "Spots" sheet of the same file.
- **Spots tab:** add or remove delivery spots.
- **Settings tab:** enter the canteen's UPI ID.
- **People tab:** once the vendor has signed in once, set his role to **vendor**.

## Step 6: Turn on the free "keep awake" alarm

This stops Supabase from pausing Foodsters during holidays.

1. In your GitHub repository, open **Settings → Secrets and variables → Actions** and click **New repository secret** twice:
   - Name `SUPABASE_URL`, value = your Project URL from Step 1
   - Name `SUPABASE_ANON_KEY`, value = your publishable key from Step 1
2. Go back to the repository's main page and click **Add file → Create new file**.
3. In the file name box, type exactly: `.github/workflows/keepalive.yml`
4. Open `.github/workflows/keepalive.yml` from this folder in Notepad, copy everything, paste it into the big box and click **Commit changes**. (On some computers the `.github` folder is hidden, which is why we create it this way.)
5. Open the **Actions** tab, click **Keep Foodsters awake → Run workflow** to test it. A green tick means it works. From now on it runs by itself every 3 days.

## Step 7: Share with staff

Send the app link on the staff WhatsApp group. On Android Chrome: open the link, tap ⋮ and choose **Add to Home screen**. On iPhone Safari: tap Share and choose **Add to Home Screen**.

Tell staff: enter your email, type the 6-digit code from your inbox, and you stay signed in. If the code isn't in the inbox, check Spam or Promotions.

Tell the vendor his morning routine:
1. Open Foodsters. It opens on **Today's menu**: tick what he's making (or tap **Same as last time**) and tap **Open today's menu**. Staff can't order until he does this; every item starts switched off each morning.
2. Go to **Orders** and tap **Turn on alerts**. Keep the phone on that screen, plugged in.
3. If something runs out, untick it in **Today's menu** and tap **Update**.

---

## Lunch subscription and payments

- **Lunch dishes:** in Admin → Items, give lunch dishes the category **Lunch** (e.g. Veg Thali, Dal Rice). Subscribers choose from the Lunch items the vendor switches on that day.
- **Staff → Lunch tab:** tap the days they want lunch for the month (changeable until the day before) and choose a delivery spot. On a lunch day they pick one dish; it goes on their monthly bill.
- **Vendor → Lunch tab:** today's lunch list by spot, who still hasn't chosen, dish totals, and tomorrow's count.
- **Vendor → Money tab:** today's sales, pending payments (Mark paid), and each person's monthly lunch bill (Mark paid / view screenshot).
- **Vendor → Orders → Done today:** every delivered order today with its payment status and Mark paid.
- **Vendor → Money → Daily accounts:** pick any day to see total sales, cash received, UPI received, unpaid, monthly lunch and all transactions; download the day as Excel.
- **Vendor → Menu → Add a new item:** the vendor can add a dish himself; it goes on today's menu immediately.
- **UPI pay later:** staff can order by UPI without a screenshot and upload it later from My orders. When the vendor delivers he taps **Delivered & paid** or **Delivered, pay later**.

## What it costs

**₹0.** Supabase, Brevo and GitHub are all on free plans with no card. Login codes are emails, so signing in and out as often as anyone likes costs nothing. Brevo's free plan sends a few hundred emails a day, far more than a canteen needs.

## Good to know

- **Free limits:** Supabase's free plan covers a school canteen easily. The keep-awake alarm prevents the holiday pause. If the app ever stops loading anyway, open supabase.com and click **Restore project**.
- **Screenshots:** they're shrunk before upload, and the canteen phone deletes ones older than 6 months automatically. Check Admin → Usage now and then. Order records are kept.
- **Monthly backup:** the free plan has no automatic backups. Once a month, open **Admin → Settings → Download orders as Excel** and save the file to Google Drive.
- **Code not arriving:** check Spam or Promotions, then tap **Resend code** after a minute. Brevo's **Transactional → Logs** shows whether it was sent.
- **Changing things later:** menu, spots and UPI ID change from the Admin panel. If I send you updated app files, upload them on GitHub with **Add file → Upload files** and click **Commit changes**.


## Usage meter (Admin → Usage)
Run `supabase/update-usage.sql` once in Supabase → SQL Editor. The Usage tab then shows how full each free plan is: green = plenty, amber = keep an eye, red = act (download the Excel backup first, then clear old screenshots).


## Phone orders (Canteen → Orders → + Phone order)
Run `supabase/update-phone-orders.sql` once. The canteen picks an app member or types a new name under "Order for"; new names are saved as phone customers and suggested next time.
