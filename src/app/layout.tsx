import type { Metadata } from 'next';
import './globals.css';
import Sidebar from '@/components/Sidebar';

export const metadata: Metadata = {
  title: 'CodePilot AI — Code Review Co-Pilot',
  description:
    'AI-powered asynchronous code review assistant that integrates with GitHub to identify bugs, security risks, and architectural violations with inline PR comments.',
  keywords: ['code review', 'AI', 'GitHub', 'pull request', 'security', 'devops'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="app-layout">
          <Sidebar />
          <main className="main-content">{children}</main>
        </div>
      </body>
    </html>
  );
}
