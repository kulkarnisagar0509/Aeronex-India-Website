# Aeronex India website: progress

Last updated: 1 January 2027

**Live:** https://aeronex-india.vercel.app (Vercel, production)

## Done

- All 9 pages: Home, About, Products, Technology, Applications, Capabilities, Research, News, Contact
- 3D aircraft and terrain scenes, with still images first on phones
- Search and sharing tags, sitemap and robots file, using the live address
- Accessibility: no axe violations on any page (desktop and simulated Pixel)
- Git repository set up; Vercel project connected to it, production branch `main`
- Deployed to production and checked: all pages load with no console errors or broken images

## Lighthouse performance (local production build)

| Page | Mobile | Desktop |
|---|---|---|
| Home | 86 | 69-72 |
| Products | 87 | 97 |
| Technology | 86-87 | 89 |
| Applications | 85-86 | 77 |
| Contact | 94 | not recorded |
| About | not recorded | 100 |

Accessibility, best practices and SEO score 100, except News SEO (69), which is
deliberately hidden from search engines while it has no articles.

## Tested

- Chrome, Edge, Firefox and WebKit on desktop; simulated iPhone, iPad and Pixel (local build)
- Live site: Chrome desktop (all pages) and Chrome at phone size (Home, Products, Contact)

Not tested: real iPhone, iPad or Android devices, and Safari on a Mac.

## To do before launch

- [ ] Contact form: not connected. Visitors are told their message was not sent.
      Set `RESEND_API_KEY`, `ENQUIRY_TO` and `ENQUIRY_FROM`, or `ENQUIRY_WEBHOOK_URL`, in Vercel
- [ ] Final domain: add it in Vercel and set `NEXT_PUBLIC_SITE_URL`
- [ ] Vercel plan: Hobby is for non-commercial use; a company site normally needs Pro
- [ ] Try the site on real phones and tablets
- [ ] News: add the first article, then allow search engines to index the page

## Working on it

- `npm run dev` runs the site at http://localhost:3000
- Pushing to `main` publishes to the live site
