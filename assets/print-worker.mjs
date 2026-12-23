import qrcode from './vendor/qrcode.mjs';

export function makeCode(payload) {
  const qr = qrcode(0, 'M');
  qr.addData(payload);
  qr.make();
  return qr.createSvgTag({ scalable: true, alt: 'Music card QR' });
}

if (typeof document === 'undefined') {
  self.onmessage = ({ data }) => self.postMessage(makeCode(data));
}
