# Apex Research — private owner dashboard and opt-in public educational website

This update preserves the original private site, dashboard, saved drafts, revision history and persistent disk. It adds a separate, curated, read-only educational page with the approved logo, lab imagery, color scheme and 21+ self-confirmation. No product catalog, prices, shopping cart, order forms, prescription or usage guidance, or payments are exposed on the public page. The laboratory imagery is illustrative; facility and product approval claims are not included.

## Updating the existing service (do not create a second service)
1. Extract the update ZIP using Windows **Extract All**. The five files should be at the top level.
2. In your existing **private** GitHub repository, upload all five extracted files at the repository root and commit to main. Replace the four existing files; public-education.html is new. Do not upload a password, secret, ZIP file, or persistent data folder.
3. In the existing Render service, manually deploy the latest commit. Keep all current settings and disk unchanged: Node, npm run check, npm start, /healthz, APEX_DATA_DIR=/var/data. The existing hashed owner password and saved data are retained. No new environment variables are required.
4. After a successful deploy, open https://apexresearchusa.net/admin and sign in again. Click **Public website** in the left menu. Public access defaults to OFF. Choose **Preview educational website** to review the standalone education page.
5. Before enabling public access, check desktop and mobile layout, age confirmation and all links; review public wording and applicable requirements. This is not a production security or legal compliance certification.
6. When ready, select **Enable public educational access**, confirm, and open https://apexresearchusa.net in a fresh incognito window. Confirm it opens the educational page, not the private catalog. Verify https://apexresearchusa.net/admin still requires a password, and that order requests remain unavailable.
7. The same control can turn public access OFF immediately without deleting the website, domain, or saved content. The approved private website is available through **Open approved preview** and the saved draft through **Preview saved draft**.

## Notes
- The public page uses separately reviewed, fixed educational copy and links to NHGRI, PubMed, ClinicalTrials.gov and FDA. Existing owner catalog/draft edits do not change the public page. The website remains unindexed by search engines for this initial release.
- The age screen is a self-attestation in browser session storage, not identity verification.
- Only the custom domain serves the public page when enabled; the existing Render service address remains owner-only.
- Keep the repository private and never share the owner password. Enable multifactor authentication for your GitHub and Render accounts and periodically review security and backup procedures.
- Current hosted website is not an operational storefront; order requests, email checkout and payments remain disabled.
