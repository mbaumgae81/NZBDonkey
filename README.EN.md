[![Chrome users](https://img.shields.io/chrome-web-store/users/edkhpdceeinkcacjdgebjehipmnbomce?style=plastic&label=Chrome%20users)](https://chrome.google.com/webstore/detail/nzbdonkey/edkhpdceeinkcacjdgebjehipmnbomce)
[![Firefox users](https://img.shields.io/amo/users/nzbdonkey?style=plastic&label=Firefox%20users)](https://addons.mozilla.org/de/firefox/addon/nzbdonkey/)
[![Latest release](https://img.shields.io/github/v/release/Tensai75/NZBDonkey?include_prereleases&display_name=tag&logo=github&label=latest%20release&style=plastic)](https://github.com/Tensai75/NZBDonkey/releases/latest)
[![Latest stable release](https://img.shields.io/github/v/release/Tensai75/NZBDonkey?display_name=tag&logo=github&label=latest%20stable%20release&style=plastic)](https://github.com/Tensai75/NZBDonkey/releases/latest)
[![Workflow status](https://img.shields.io/github/actions/workflow/status/Tensai75/NZBDonkey/semantic_release.yaml?style=plastic)](https://github.com/Tensai75/NZBDonkey/actions/workflows/semantic_release.yaml)


![NZBDonkey logo](https://raw.githubusercontent.com/Tensai75/NZBDonkey/master/icons/NZBDonkey_128.png 'NZBDonkey Logo')

# NZBDonkey

### The ultimate NZB file downloader extension for Chrome and Firefox

## This independent fork

This is an independent fork maintained by **mbaumgae81** of [Tensai75/NZBDonkey](https://github.com/Tensai75/NZBDonkey), whose original author is **Tensai75**. It preserves the upstream name, copyright and MIT licence attribution while adding the NZB Monkey adapter routing described below. Fork release **1.8.1 Monkey Fork 1** has numeric manifest version `1.8.1`; its upstream base is `v1.8.0` plus fork commits. It is not an official upstream, Chrome Web Store, Firefox Add-ons, or auto-update release.

## Download and manual installation

Download the built `NZBDonkey-Monkey-Fork-v1.8.1-chrome.zip` from this fork's GitHub Release and verify it with the accompanying `SHA256SUMS`. The ZIP is a prebuilt unpacked Chrome/Brave MV3 extension; it is not an npm package and is not installed from an extension store.

For German Brave/Chrome installation and NZB Monkey configuration instructions, see the release asset `INSTALLATION-DE.txt`.

## Supported target applications

<a href="#" title="local download"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/download.png" title="local download" alt="Download" width="48"/></a>
<a href="https://sabnzbd.org/" title="Sabnzbd"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/sabnzbd.png" alt="Sabnzbd" width="48"/></a>
<a href="https://nzbget.com/" title="NZBGet"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/nzbget.png" alt="NZBGet" width="48"/></a>
<a href="https://www.synology.com/en-global/dsm/packages/DownloadStation" title="Synology Download Station"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/synology.png" alt="Synology Downloadstation" width="48"/></a>
<a href="https://jdownloader.org/" title="JDownloader"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/jdownloader.png" alt="JDownloader 2" width="48"/></a>
<a href="https://premiumize.me" title="Premiumize.me"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/premiumize.png" alt="Premiumize.me" width="48"/></a>
<a href="https://torbox.app" title="Torbox.app"><img src="https://raw.githubusercontent.com/Tensai75/NZBDonkey/refs/heads/master/src/public/img/torbox.png" alt="Torbox.app" width="48"/></a>


## Description

Add-on to automatically download NZB files or send them to NZBGet, SABnzbd, Synology Download Station, JDwonloader, Premiumize.me or Torbox.app.

- Works either with NZBLNK links or with header, password and title information provided as plain text.
- Searches sequentially or simultaneously in different NZB search engines
- Provides the ability to intercept and process NZB file downloads from any website
- Highly configurable
  - Multiple target applications can be configured for the NZB file:
    - Download to the download folder of the browser
    - Send directly to SABnzbd, NZBGet, Synology Download Station, JDownloader, Premiumize.me or Torbox.app
  - Support for categories (if supported by the target application)
    - The categories can be freely configured for each target application with various options:
      - Automatic setting of a category based on the title or file name of the NZB file (with fallback option)
      - Set a default category for all NZB files
      - Manual selection of the category from the categories of the target application
  - Enable/disable the NZB file completeness check with separate thresholds for file and segment completeness
  - NZB search engines can be set up from existing templates or completely freely
  - and more...

## NZB Monkey adapter and search ownership

NZBDonkey can hand a **complete original NZBLNK** (`h`, `g`, `d`, optional `t` and `p`) to an NZB Monkey adapter. Configure it under **General settings → NZB Monkey adapter**:

- **Adapter URL** is the adapter base URL; NZBDonkey posts to `<base>/api/queue`.
- **Adapter token** is sent as `Authorization: Bearer <token>`; a pasted `Bearer ` prefix is accepted and removed before sending. The extension stores its adapter URL and token in its own local browser storage. This is separate from the adapter web UI login and from SABnzbd's own API key.
- The adapter endpoint must accept `POST /api/queue` with `{ "nzblnk": "..." }` and return `202` plus `id`, `state`, `accepted: true`, and `duplicate`.

### Choose one mode

With **Use NZB Monkey** enabled, select one of these modes:

1. **Directly queue with NZB Monkey** — the default and compatibility mode. Every valid NZBLNK goes directly to Monkey; browser search engines, NZB validation, browser downloads, and NZBDonkey download targets are bypassed. This preserves the behavior of installations created before this setting existed.
2. **Search enabled engines first, then NZB Monkey** — NZBDonkey runs its enabled normal search engines in the configured sequential or parallel order. A valid NZB from any engine stays browser-managed and follows the normal validation, dialog, and configured target pipeline. Only when every enabled engine produces no usable NZB does NZBDonkey submit the **unchanged full original NZBLNK** to Monkey once. If no engine is enabled, a valid NZBLNK also falls back to Monkey in this mode.

When Monkey is disabled, NZBDonkey always uses normal search engines; no engine result is sent to Monkey. Request cancellation/`AbortError` is not treated as an empty result and is not converted into a Monkey submission.

### Queue ownership and errors

A successful `202` is durable server-queue acceptance, not a browser NZB download. Monkey owns the subsequent NNTP search and its configured server-side SABnzbd delivery. Do not configure a browser SABnzbd target for the same Monkey-routed link: doing both can create duplicate downloads. The normal NZBDonkey target pipeline is used only for a browser-found NZB.

Adapter failures stop the Monkey route and are shown by NZBDonkey: `401` token rejected, `403` denied, `404` queue endpoint missing, `429` busy/full, `422` rejected NZBLNK, other HTTP statuses as queue-request failures, invalid `202` bodies as acceptance failures, and timed-out queue requests as timeouts. In search-engines-first mode, ordinary search engine errors, invalid results, and no-result responses are treated as no usable NZB and permit the one Monkey fallback; cancellation remains cancellation.

**Limits:** NZBDonkey makes at most one Monkey queue request per processed NZBLNK and does not poll the queue or download a server-generated NZB. Adapter admission capacity, search timeout, retry policy, NNTP access, and SABnzbd delivery are server-owned. Search-engines-first does not retry failed browser engines through Monkey more than once, and it cannot recover an invalid NZBLNK before the adapter request.

## Local build and list defaults

Install dependencies with `npm ci` (or `npm install` when updating dependencies), then run:

```bash
npm test
npm run compile
npm run build
```

`npm test` runs the focused Node tests. `npm run compile` runs Vue/TypeScript checking and `npm run build` produces the Chrome MV3 extension in `dist/chrome-mv3`; use `npm run build:firefox` for Firefox. The local build embeds working default list URLs for `Tensai75/NZBDonkey` on the `master` branch. Override them only for a fork build with `WXT_REPOSITORY_NAME=owner/repository` and `WXT_BRANCH_NAME=branch`; category, interception-domain, and search-engine list URLs must remain reachable.

The extension is not a Monkey deployment: Monkey endpoint/token, NNTP credentials, queue state, and SABnzbd delivery configuration stay server-side. This repository does not install, reload, or modify an existing browser extension or production adapter.
