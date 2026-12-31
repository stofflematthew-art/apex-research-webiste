# Apex Research — educational inquiries update (private review first)

This update retains the original private preview, approved logo and artwork, private pricing and package information, existing owner dashboard, draft history and authentication. It removes the visible cart, quantity stepper, manual invoice form and order submission logic from the private preview. The existing server also rejects order requests. The separate public educational page remains independent of the private catalog.

## What's new
- CONTACT in the original site's shared navigation, and Educational Inquiries on the individual research articles, lead to one general contact view.
- The public educational page includes a CONTACT navigation link and an Educational Inquiries link in the research library. Its contact view uses the existing original colors and logo.
- EMAIL US opens a visitor's configured email application with apex.nutrition2021@gmail.com and the fixed subject "Apex Research USA | Website Educational Inquiry". The email body is blank. No item selections, prices, quantities or order details are transferred, and nothing is sent automatically.
- Corrected a pre-existing SARMs label-image index reference in the private preview so it uses the approved corresponding image.

## When ready to install (no need to install until you are ready)
1. Keep the existing GitHub repository private and keep the current Render service. Do not create a new service.
2. Extract this ZIP. There are three files: index.html, public-education.html and README.md.
3. Open https://github.com/stofflematthew-art/apex-research-webiste. On its Code tab, click Add file, then Upload files. Drag the three extracted files into the page at the repository root, not the ZIP. Commit directly to main; this replaces only those three files. Do not upload credentials, secrets, or persistent data.
4. Open https://dashboard.render.com and choose the existing apex-research-webiste service. Click Manual Deploy, then Deploy latest commit. Wait for Deploy succeeded. Leave the existing Node, persistent disk, environment variables and other service settings unchanged.
5. Sign in at https://apexresearchusa.net/admin. Select Open approved preview and review the original design, pricing reference and research pages. Choose Contact to preview the general inquiries view.
6. In the owner dashboard choose Public website, then Preview educational website. Test age confirmation, home navigation, research and contact links on desktop and mobile. Clicking Email Us should open a blank draft with the general subject; do not test by actually sending a message unless intended. A configured email app is required.
7. Keep public access OFF while reviewing. When ready for the separate educational public page, review the wording and applicable requirements, then choose Enable public educational access in the owner dashboard. In a fresh private browser window verify that both custom-domain addresses display the educational page, not the private catalog; verify /admin and /admin/approved remain protected. The public access control can be turned OFF if required.
8. If a new issue appears, pause the public page if enabled, and use your prior reviewed GitHub revision to roll back. Do not delete the persistent disk.

## Testing and scope
- Local JavaScript syntax checks, server authentication, protected content, draft editing / apply / backup, restart persistence, and opt-in public access passed.
- Script-level simulated navigation checks passed for the contact and research views, private catalog and age confirmation. The approved embedded image payloads, catalog data arrays and original prices file were verified unchanged.
- The available runtime had no working browser binary, so real desktop/mobile visuals and the external email-client handoff still require review on the hosted preview. This is not a complete security or legal compliance audit.
- This update does not enable public access, expose the private priced catalog, create product-specific email requests, or alter hosting settings. No live deployment was performed.
