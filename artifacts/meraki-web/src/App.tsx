import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { Layout } from "@/components/layout";
import { ProtectedRoute } from "@/components/protected-route";
import { ErrorBoundary } from "@/components/error-boundary";

// Pages
import Home from "@/pages/home";
import Login from "@/pages/login";
import Register from "@/pages/register";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import Services from "@/pages/services";
import ServiceDetail from "@/pages/service-detail";
import Workers from "@/pages/workers";
import WorkerDetail from "@/pages/worker-detail";
import Book from "@/pages/book";
import Bookings from "@/pages/bookings";
import BookingDetail from "@/pages/booking-detail";
import Plans from "@/pages/plans";
import Dashboard from "@/pages/dashboard";
import BecomeAHelper from "@/pages/become-a-helper";
import Terms from "@/pages/terms";
import Privacy from "@/pages/privacy";
import Contact from "@/pages/contact";
import AdminDashboard from "@/pages/admin-dashboard";
import AdminWorkers from "@/pages/admin-workers";
import AdminBookings from "@/pages/admin-bookings";
import AdminUsers from "@/pages/admin-users";
import AdminApplications from "@/pages/admin-applications";
import Profile from "@/pages/profile";
import NotFound from "@/pages/not-found";
import BookingConfirmation from "@/pages/booking-confirmation";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        {/* Public Routes */}
        <Route path="/" component={Home} />
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/forgot-password" component={ForgotPassword} />
        <Route path="/reset-password/:token" component={ResetPassword} />
        <Route path="/services" component={Services} />
        <Route path="/workers" component={Workers} />
        <Route path="/workers/:id" component={WorkerDetail} />
        <Route path="/plans" component={Plans} />
        <Route path="/book" component={Book} />
        <Route path="/become-a-helper" component={BecomeAHelper} />
        <Route path="/terms" component={Terms} />
        <Route path="/privacy" component={Privacy} />
        <Route path="/contact" component={Contact} />

        {/* Mobile-first customer app (same screens under /app) */}
        <Route path="/app" component={Home} />
        <Route path="/app/services" component={Services} />
        <Route path="/app/services/:id" component={ServiceDetail} />
        <Route path="/app/workers" component={Workers} />
        <Route path="/app/workers/:id" component={WorkerDetail} />
        <Route path="/app/plans" component={Plans} />
        <Route path="/app/book" component={Book} />
        <Route path="/app/booking-confirmed/:id" component={BookingConfirmation} />
        <Route path="/app/become-a-helper" component={BecomeAHelper} />
        <Route path="/app/contact" component={Contact} />
        <Route path="/app/terms" component={Terms} />
        <Route path="/app/privacy" component={Privacy} />

        {/* Protected Household Routes */}
        <Route path="/dashboard">
          {() => <ProtectedRoute><Dashboard /></ProtectedRoute>}
        </Route>
        <Route path="/bookings">
          {() => <ProtectedRoute><Bookings /></ProtectedRoute>}
        </Route>
        <Route path="/bookings/:id">
          {() => <ProtectedRoute><BookingDetail /></ProtectedRoute>}
        </Route>
        <Route path="/profile">
          {() => <ProtectedRoute><Profile /></ProtectedRoute>}
        </Route>

        <Route path="/app/dashboard">
          {() => <ProtectedRoute><Dashboard /></ProtectedRoute>}
        </Route>
        <Route path="/app/bookings">
          {() => <ProtectedRoute><Bookings /></ProtectedRoute>}
        </Route>
        <Route path="/app/bookings/:id">
          {() => <ProtectedRoute><BookingDetail /></ProtectedRoute>}
        </Route>
        <Route path="/app/profile">
          {() => <ProtectedRoute><Profile /></ProtectedRoute>}
        </Route>

        {/* Protected Admin Routes */}
        <Route path="/admin">
          {() => <ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute>}
        </Route>
        <Route path="/admin/workers">
          {() => <ProtectedRoute requireAdmin><AdminWorkers /></ProtectedRoute>}
        </Route>
        <Route path="/admin/bookings">
          {() => <ProtectedRoute requireAdmin><AdminBookings /></ProtectedRoute>}
        </Route>
        <Route path="/admin/users">
          {() => <ProtectedRoute requireAdmin><AdminUsers /></ProtectedRoute>}
        </Route>
        <Route path="/admin/applications">
          {() => <ProtectedRoute requireAdmin><AdminApplications /></ProtectedRoute>}
        </Route>

        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <ErrorBoundary>
              <Router />
            </ErrorBoundary>
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
