/**
 * Main Application Component with Routing
 * Per UI Specification Section 3.2 - Route Configuration
 * [HIGH] Pattern 17: Link-Route Parity - all links have corresponding routes
 */

import { Route, Switch } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

// Public Pages
import { LandingPage } from '@/pages/public/LandingPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import { VerifyEmailPage } from '@/pages/public/VerifyEmailPage';
import { AcceptInvitePage } from '@/pages/public/AcceptInvitePage';
import { ResetPasswordPage } from '@/pages/public/ResetPasswordPage';

// Protected Pages
import { DashboardPage } from '@/pages/protected/DashboardPage';
import { CreateProjectPage } from '@/pages/protected/CreateProjectPage';
import { ProjectOverviewPage } from '@/pages/protected/ProjectOverviewPage';
import { ProjectConfigPage } from '@/pages/protected/ProjectConfigPage';
import { ProjectProcessingPage } from '@/pages/protected/ProjectProcessingPage';
import { ProjectResultsPage } from '@/pages/protected/ProjectResultsPage';
import { UserSettingsPage } from '@/pages/protected/UserSettingsPage';

// 404 Page
import { NotFoundPage } from '@/pages/public/NotFoundPage';

function App() {
  return (
    <ErrorBoundary>
      <Switch>
        {/* Public Routes */}
        <Route path="/" component={LandingPage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/register" component={RegisterPage} />
        <Route path="/verify-email" component={VerifyEmailPage} />
        <Route path="/reset-password" component={ResetPasswordPage} />
        <Route path="/invite/:token" component={AcceptInvitePage} />

        {/* Protected Routes - wrapped in AppLayout */}
        <Route path="/dashboard">
          <ProtectedRoute>
            <AppLayout>
              <DashboardPage />
            </AppLayout>
          </ProtectedRoute>
        </Route>

        <Route path="/projects/new">
          <ProtectedRoute>
            <AppLayout>
              <CreateProjectPage />
            </AppLayout>
          </ProtectedRoute>
        </Route>

        <Route path="/projects/:projectId">
          {(params) => (
            <ProtectedRoute>
              <AppLayout>
                <ProjectOverviewPage projectId={params.projectId} />
              </AppLayout>
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/projects/:projectId/configure">
          {(params) => (
            <ProtectedRoute>
              <AppLayout>
                <ProjectConfigPage projectId={params.projectId} />
              </AppLayout>
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/projects/:projectId/processing">
          {(params) => (
            <ProtectedRoute>
              <AppLayout>
                <ProjectProcessingPage projectId={params.projectId} />
              </AppLayout>
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/projects/:projectId/results">
          {(params) => (
            <ProtectedRoute>
              <AppLayout>
                <ProjectResultsPage projectId={params.projectId} />
              </AppLayout>
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/settings">
          <ProtectedRoute>
            <AppLayout>
              <UserSettingsPage />
            </AppLayout>
          </ProtectedRoute>
        </Route>

        {/* 404 Fallback */}
        <Route>
          <NotFoundPage />
        </Route>
      </Switch>
    </ErrorBoundary>
  );
}

export default App;
