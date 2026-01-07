import type { Metadata } from "next";
import "./globals.scss";
import { UserProvider } from "@/contexts/UserContext";
import { NotifProvider } from "@/contexts/NotificationContext";
import { ThemeProvider } from "next-themes";
import { ToastContainer } from "@/components/ToastContainer";
import { PostsProvider } from "@/contexts/PostsContext";
import { ChatProvider } from "@/contexts/ChatContext";
import { ChatModal } from "@/components/chat/ChatModal";

export const metadata: Metadata = {
  title: "Social Agregator",
  description: "Projekt zaliczeniowy Frontend Development",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('dark_mode');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (saved === 'true' || (!saved && prefersDark)) {
                    document.documentElement.setAttribute('data-theme', 'dark');
                    document.documentElement.style.colorScheme = 'dark';
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <ThemeProvider
          attribute="data-theme"
          storageKey="dark_mode"
          defaultTheme="system"
        >
          <UserProvider>
            <NotifProvider>
              <ChatProvider>
                <PostsProvider>{children}</PostsProvider>
                <ChatModal />
              </ChatProvider>
            </NotifProvider>
          </UserProvider>
          <ToastContainer />
        </ThemeProvider>
      </body>
    </html>
  );
}
