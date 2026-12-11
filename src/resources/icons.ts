import { ChartColumn, Facebook, Instagram, QrCode, Twitter } from 'lucide-react';

// Icons the app adds to Once UI's built-in set (which has no QR code and no
// brand marks). Register a name here and in IconLibraryOverrides below, then
// use it like any built-in icon name.
export const appIcons = {
  qrCode: QrCode,
  chart: ChartColumn,
  instagram: Instagram,
  facebook: Facebook,
  twitter: Twitter,
};

declare module '@once-ui-system/core' {
  interface IconLibraryOverrides {
    qrCode: true;
    chart: true;
    instagram: true;
    facebook: true;
    twitter: true;
  }
}
