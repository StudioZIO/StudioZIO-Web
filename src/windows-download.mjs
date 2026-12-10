/* The Windows control that sits beside every "Download for macOS" button.

   A product whose catalogue entry carries a published, signed Windows
   installer (product.windows) gets a working download button. Every other
   product gets the same label greyed out and disabled, with "Planned for 2027"
   directly under it, so no page can offer a Windows file that has not been
   published. */
function escapeAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function windowsDownloadButton(product) {
  const win = product.windows;
  if (win) {
    return `<a class="btn btn-primary" href="${escapeAttr(win.downloadUrl)}"
              data-event="download_click" data-ev-product="${escapeAttr(product.slug)}" data-ev-version="${escapeAttr(win.version)}" data-ev-platform="windows">Download for Windows</a>`;
  }
  return `<span class="win-planned"><span class="btn btn-disabled" aria-disabled="true">Download for Windows</span><span class="form-hint">Planned for 2027</span></span>`;
}
