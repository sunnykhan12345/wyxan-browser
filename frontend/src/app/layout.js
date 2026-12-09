import './globals.css';

export const metadata = {
  title: 'The Small Web',
  description: 'A browser for a small web of independent sites.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
