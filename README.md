# SlideMan

Slides, notes and past questions, shared by University of Ghana students.

Built with Vite, Tailwind CSS, Supabase (accounts, database, files) and Cloudflare Workers (hosting).

```
npm install
npm run dev
```

## Put it online (Cloudflare)

1. Cloudflare dashboard > **Workers & Pages** > **Create** > **Import a repository** > choose `slideman`.
2. Project name: `slideman`. Build command: `npm run build`. Deploy command: `npx wrangler deploy`.
3. **Deploy**, then copy the `https://slideman.….workers.dev` address.

## Point Supabase at the site

Supabase > `slideman` > **Authentication** > **URL Configuration**:
set **Site URL** to the site address and add the same address under **Redirect URLs**.

## Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com), create a project called `SlideMan`.
2. Open **Google Auth Platform**. Fill in the app name and your email, choose **External**, then publish the app.
3. **Clients** > **Create client** > **Web application**.
   Authorised redirect URI: `https://ybcdfevxejhldvpxoqpi.supabase.co/auth/v1/callback`
4. Copy the Client ID and Client secret into Supabase > **Authentication** > **Sign In / Providers** > **Google**, switch it on and save.

Never put the client secret in this repository or in a chat.

## Who can do what

- Anyone can browse titles and course pages.
- Only verified `@st.ug.edu.gh` accounts (plus owners listed in `private.admins`) can upload, download, save or report.
- Reports: Supabase > **Table Editor** > `reports`. To remove a file, delete its row in `materials` and its objects in **Storage**.

## Not done yet

- Email and password sign-up needs a custom email (SMTP) service in Supabase. Until then, use Google.
- Upload guidelines, About, Contact and Privacy pages need wording from the owner.
- Free Supabase projects pause after a week without activity; restore them in the dashboard.
