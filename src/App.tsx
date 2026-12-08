import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { PropertiesPage } from './pages/PropertiesPage';
import { PropertyDetailsPage } from './pages/PropertyDetailsPage';
import { AgentsPage } from './pages/AgentsPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { LoginPage } from './pages/LoginPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function AppShell() {
  const { route, branding } = useApp();
  const path = route.split('?')[0];

  let content: React.ReactNode = <HomePage />;

  if (path === '/' || path === '') {
    content = <HomePage />;
  } else if (path === '/properties') {
    content = <PropertiesPage />;
  } else if (path === '/buy') {
    content = <PropertiesPage forcedListingType="Sale" />;
  } else if (path === '/rent') {
    content = <PropertiesPage forcedListingType="Rent" />;
  } else if (path.startsWith('/properties/')) {
    const idStr = path.replace('/properties/', '').split('/')[0];
    const id = Number(idStr);
    content = Number.isInteger(id) && id > 0 ? <PropertyDetailsPage propertyId={id} /> : <PropertiesPage />;
  } else if (path === '/agents') {
    content = <AgentsPage />;
  } else if (path === '/about') {
    content = <AboutPage />;
  } else if (path === '/contact') {
    content = <ContactPage />;
  } else if (path === '/login') {
    content = <LoginPage />;
  } else if (path === '/dashboard') {
    content = (
      <ProtectedRoute>
        <UserDashboardPage />
      </ProtectedRoute>
    );
  } else if (path.startsWith('/admin')) {
    content = (
      <ProtectedRoute requireAdmin>
        <AdminDashboardPage />
      </ProtectedRoute>
    );
  } else {
    content = <HomePage />;
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: branding.backgroundColor || '#FFFFFF' }}
    >
      <Navbar />
      <div className="flex-1">{content}</div>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
