# Website: Centre for Advanced Chip Packaging & OSAT Research, Odisha

A fast, simple website that you own and host yourself. It has no database and no plugins to update: it is built from plain text files into ordinary web pages.

## 1. What is in this folder

| Folder or file | What it is |
|---|---|
| `site.config.json` | Site name, short name, domain, email addresses and the form setting. **Edit this first.** |
| `content/pages/` | The text of each page (Home, About, Lab & Services, Programmes, Contact); the Write for us section of the Research page is in `content/partials/contribute.html`. Plain HTML. |
| `content/articles/` | Research articles, one Markdown file each. |
| `static/contribute/article-template.md` | The template contributors download from the Research page (Write for us section). |
| `assets/` | Styles (`css/style.css`), the small script (`js/main.js`), the logo and pictures (`img/`). |
| `build.js` | Turns everything above into the finished website in `dist/`. |
| `dist/` | The finished website. This is what you upload to your host. |

## 2. Run it on your computer

1. Install **Node.js** (version 18 or later) from nodejs.org. Nothing else is needed.
2. Open a terminal in this folder and run:

   ```
   node build.js --serve
   ```

3. Open **http://localhost:8080** in your browser. Each time you change a file, run the command again.

## 3. Change the basics

Open `site.config.json` and set:

- `shortName`: the short name shown in the header (for example `CACPOR` or `O-Chip Lab`).
- `domain` and `baseUrl`: your domain, for example `capor.org` and `https://capor.org`.
- `email` and `editorEmail`: the addresses for enquiries and article submissions.
- `address`: the address shown on the Contact page.
- `formEndpoint`: see section 6.

To change the logo, replace `assets/img/logo-mark.svg` and `favicon.svg` with your own (keep the same file names).

## 4. Put it online

### GitHub Pages (how this site is set up)

The file `.github/workflows/deploy.yml` builds the site and publishes it to GitHub Pages every time a change is saved to the `main` branch.

1. In the repository, open **Settings** → **Pages** and set **Source** to **GitHub Actions**.
2. Each change then appears under the **Actions** tab; a green tick means it is live.
3. To use your own domain, enter it under **Settings** → **Pages** → **Custom domain**, add the DNS records GitHub shows at your domain registrar, and tick **Enforce HTTPS** when it becomes available.

GitHub Pages is free for public repositories. For a private repository, the organisation needs a paid GitHub plan.

### Option B: your own server

If you want the site on a server you control (for example, a small cloud server in an Indian region):

1. Create an Ubuntu server and point your domain's **A record** to its IP address.
2. Install a web server and a free certificate:

   ```
   sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx
   ```

3. On your computer, build the site and copy `dist/` to the server:

   ```
   node build.js
   rsync -av --delete dist/ user@your-server:/var/www/capor/
   ```

4. Create `/etc/nginx/sites-available/capor`:

   ```
   server {
     server_name capor.org www.capor.org;
     root /var/www/capor;
     index index.html;
     error_page 404 /404.html;
     location / { try_files $uri $uri.html $uri/ =404; }
   }
   ```

5. Enable it and add HTTPS:

   ```
   sudo ln -s /etc/nginx/sites-available/capor /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d capor.org -d www.capor.org
   ```

Repeat step 3 whenever you update the site.

### Email on your domain

Set up `info@` and `editor@` addresses with an email provider such as Zoho Mail or Google Workspace. The provider gives you DNS records (MX, SPF, DKIM) to add at your domain registrar.

## 5. Publishing articles from contributors

### The editorial process

1. **Proposal.** A contributor sends a title and abstract through the Research page (Write for us section). It arrives in the `editorEmail` inbox (or your form service).
2. **Accept and assign.** An editor replies within two weeks and, if accepted, assigns a reviewer. Students can ask for a mentor.
3. **Draft.** The author writes using the article template (Markdown) or sends a Word file.
4. **Review.** At least one reviewer reads it; research notes and reviews get a technical peer review. Check for confidential data, permissions for figures, and references.
5. **Publish.** The editor adds the file to `content/articles/` and the site rebuilds.

### Adding an article

1. Save the article as `content/articles/short-title-of-article.md`. The file name becomes the web address (`/articles/short-title-of-article.html`).
2. Make sure the block at the top is filled in:

   ```
   ---
   title: Article title
   author: Author Name; Co-author Name
   affiliation: Institution
   date: 2027-01-15
   type: Research note
   tags: [Reliability, Failure analysis]
   summary: One or two sentences for the article list.
   reviewed: yes
   ---
   ```

   - `type`: Explainer, Research note, Review, Case study or Opinion.
   - `reviewed: yes` shows a "Peer reviewed" label.
   - Add `status: draft` to keep an article off the site while you work on it.
3. Put figures in `static/articles/` and refer to them by file name: `![Figure 1: caption](fig1.png "Figure 1: caption")`. Use distinct names, for example `jedec-fig1.png`.
4. Run `node build.js` (or save to GitHub if you use Option A).

The article appears automatically on the Research page, in the latest-articles section of the home page, in the RSS feed and in the sitemap.

**If an author sends a Word file**, convert it with Pandoc (pandoc.org): `pandoc article.docx -t gfm -o article.md --extract-media=static/articles/article-name`. Then add the block at the top and tidy the figures.

## News

News items live in `content/news/`, one Markdown file each. Copy `content/news/_template.md` to start.

- **Coverage elsewhere** (a newspaper or website article): fill in `title`, `date`, `source`, `url`, `category` and a one-line `summary` in your own words. The card on the News page and the home page links to the article.
- **The Centre's own announcement**: leave out `url` and `source`, and write the announcement below the block. It gets its own page under `/news/`.
- `category` is a short label such as *In the news*, *Announcement*, *Background* or *Ecosystem*. `dateLabel` (optional) shows a month instead of an exact date.

The three newest items appear on the home page under "In the news".

## 6. Receiving submissions

The Research page (Write for us section) has a proposal form. It works in two ways:

- **Without any set-up** (the default): pressing *Send proposal by email* opens the contributor's email app with the proposal filled in, addressed to `editorEmail`.
- **With a form service** (recommended once you start promoting the site): create a free form at Formspree, Getform, Basin or a similar service, copy the address it gives you (for example `https://formspree.io/f/abcd1234`) into `formEndpoint` in `site.config.json`, and rebuild. Submissions then arrive by email and in the service's dashboard, and contributors do not need an email app.

## 7. Growing later

When you have many contributors and editors, you can add:

- **A web editor for articles**: Decap CMS or TinaCMS add an editing screen on top of this same folder, so editors can publish without touching files.
- **Search across full text**: Pagefind adds full-text search to a site like this with one command.
- **Analytics that respect privacy**: Plausible, Umami or Cloudflare Web Analytics.

## 8. Before you go live

- [ ] Confirm the domain and the use of "O-Chip" in the name with OCAC.
- [ ] Replace placeholder emails and address in `site.config.json`.
- [ ] Ask Silicon Connect, Cirtek and other partners to approve how they are described on the About and Programmes pages, and add their logos only with permission.
- [ ] Add an academic partner once the agreement is signed.
- [ ] Add a privacy notice if you collect personal data through the form.
- [ ] Have the editorial panel review the two starter articles, or replace them.
