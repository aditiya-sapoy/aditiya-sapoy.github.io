// Tautan eksternal dibuka di tab baru, dengan aman.
document.querySelectorAll('a[href^="http"]').forEach(a => {
  if (a.origin !== location.origin) {
    a.target = '_blank';
    a.rel = 'noopener';
  }
});
