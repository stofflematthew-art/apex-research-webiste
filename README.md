# Apex Research — private hosting preview

This is the next-stage version of the approved website and owner dashboard. **Do not use it as a public storefront.** The preview is protected by the owner password; email/order requests and payments are unavailable. The original public-facing design and images have not been changed.

## GitHub (private repository)
1. Extract the entire ZIP.
2. In the private GitHub repository, choose **Add file → Upload files** (or **uploading an existing file** when empty). If you uploaded the previous package, this upload replaces files with the same names.
3. Upload the contents of the extracted folder, not the ZIP itself. All files are in one folder, and all 10 files belong at the repository root. The storefront is `index.html`; the dashboard is `admin-dashboard.html`.
4. Commit to the default branch. Never upload your local dashboard's `.apex-private` folder; do not upload a password or secret.
5. In Render's GitHub app settings, restrict access to only this private repository.

## Render (configure before deploying)
Create a Web Service using the private GitHub repository. Use:
- Name: apex-research-preview
- Runtime: Node
- Branch: main (or your repository default)
- Root Directory: leave blank
- Build command: `npm run check`
- Start command: `npm start`
- Health Check Path: `/healthz`
- Paid instance with persistent disk (do not select a plan before reviewing the cost)
- Disk: 1 GB, mount path `/var/data`
- Environment variable `APEX_DATA_DIR`: `/var/data`
- Environment variable `APEX_INITIAL_PASSWORD`: choose a unique password at least 16 characters long. Enter it only in Render's private Environment settings. Do not share it in chat or GitHub.
- Render supplies PORT and RENDER_EXTERNAL_URL automatically. Only the assigned HTTPS address is accepted.

After the first successful deployment, visit the returned onrender.com URL with /admin at the end. Sign in; verify the original design and save a small temporary text edit. Verify the edit in the private preview and check it survives a restart. Then remove the APEX_INITIAL_PASSWORD environment variable (credentials have been hashed and saved to the disk), redeploy, and verify login still works. Keep backups of storage private. Enable two-factor authentication on GitHub and Render.

## Scope / remaining work
This is a private staging test, not the final public launch. No domain DNS changes should be made yet. The original local ZIP is a separate backup. If you made local edits after downloading that ZIP, they are not included; tell us before migrating them. Additional production security review, legal/hosting-policy review, backups, final domain configuration and end-to-end browser testing are needed before making anything public. Order requests are deliberately disabled and the old email handler is not included in the staging package. The site does not process payments.
