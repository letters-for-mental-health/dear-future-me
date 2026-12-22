import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { LettersHomePage } from './pages/LettersHomePage';
import { CheckInPage } from './pages/CheckInPage';
import { ExplorePage } from './pages/ExplorePage';
import { CheckOutPage } from './pages/CheckOutPage';
import { StoriesPage } from './pages/StoriesPage';
import { AboutPage } from './pages/AboutPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { SignInPage } from './pages/SignInPage';
import { SignUpPage } from './pages/SignUpPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { MyNotebookPage } from './pages/MyNotebookPage';
import { LettersPage } from './pages/LettersPage';
import { SocietyPage } from './pages/SocietyPage';
import { BeforeItBreaksPage } from './pages/BeforeItBreaksPage';
import { WriteToSocietyPage } from './pages/WriteToSocietyPage';
import { SocietyModerationPage } from './pages/SocietyModerationPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { SupportPage } from './pages/SupportPage';
import { SITE_ID, editions, site } from './site';

// Full-page jump to another origin (React Router only navigates within this one).
function ExternalRedirect({ to }: { to: string }) {
  useEffect(() => window.location.replace(to), [to]);
  return null;
}

// Routes this edition turns off (site.features) go home instead of rendering.
const gate = (on: boolean, page: JSX.Element) => (on ? page : <Navigate to="/" replace />);
const f = site.features;

function App() {
  return (
    <MotionConfig reducedMotion="user">
    <AuthProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={site.home.layout === 'letters' ? <LettersHomePage home={site.home} /> : <LandingPage />} />
            <Route path="/check-in" element={gate(f.checkIn, <CheckInPage />)} />
            <Route path="/explore" element={gate(f.explore, <ExplorePage />)} />
            <Route path="/check-out" element={gate(f.checkOut, <CheckOutPage />)} />
            <Route path="/stories" element={gate(f.stories, <StoriesPage />)} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/feedback" element={gate(f.feedback, <FeedbackPage />)} />
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/sign-up" element={<SignUpPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/notebook" element={gate(f.notebook, <MyNotebookPage />)} />
            <Route path="/letters" element={gate(f.lettersPage, <LettersPage />)} />
            <Route path="/society" element={gate(f.societyPage, <SocietyPage />)} />
            <Route path="/before-it-breaks" element={gate(f.beforeItBreaks, <BeforeItBreaksPage />)} />
            <Route path="/society/write" element={<WriteToSocietyPage />} />
            {/* Shareable short link for DFM India. India build: go home. US build: send to the
                India site once it is live, until then the shared write flow. */}
            <Route
              path="/india"
              element={
                SITE_ID === 'india' ? <Navigate to="/" replace />
                : editions.india.live ? <ExternalRedirect to={editions.india.url} />
                : <Navigate to="/society/write" replace />
              }
            />
            <Route path="/society/moderate" element={<SocietyModerationPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </AuthProvider>
    </MotionConfig>
  );
}

export default App;
