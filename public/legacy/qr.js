export function renderQr(reference, targetId = "qr-code", size = 156) {
  const target = document.getElementById(targetId);
  if (!target) return;
  target.innerHTML = "";
  if (window.QRCode) {
    new window.QRCode(target, { text: reference, width: size, height: size, colorDark: "#20242c", colorLight: "#ffffff", correctLevel: window.QRCode.CorrectLevel.M });
  } else {
    target.innerHTML = `<div style="font-size:11px;text-align:center;padding:20px">QR library unavailable.<br><strong>${reference}</strong></div>`;
  }
}
