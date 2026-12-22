// Links made from 2017 to 2026 were /pay/abc. Where there is no server to forward them, the 404 page does it
const m = location.pathname.match(/^\/pay\/(.+?)\/?$/); if (m) location.replace('/pay/#old=' + m[1]);
