import "./globals.css";
import { Toaster } from "sonner";

export const metadata = {
  title: "Brighton Offers — desktop",
  description: "Internal offer-matching tool",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster position="bottom-right" theme="dark" />
      </body>
    </html>
  );
}
