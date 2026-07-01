function arcShowLoading() {
  const el = document.getElementById("arcLoadingOverlay");
  if (el) {
    el.hidden = false;
    el.setAttribute("aria-hidden", "false");
  }
}

function arcHideLoading() {
  const el = document.getElementById("arcLoadingOverlay");
  if (el) {
    el.hidden = true;
    el.setAttribute("aria-hidden", "true");
  }
}
