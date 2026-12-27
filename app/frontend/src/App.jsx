import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ToastViewport from './components/common/ToastViewport';
import AuthLayout from './layouts/AuthLayout';
import RootLayout from './layouts/RootLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import HomePage from './pages/HomePage';
import MatchesPage from './pages/MatchesPage';
import MatchCentrePage from './pages/MatchCentrePage';
import PredictionsPage from './pages/PredictionsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import ChatPage from './pages/ChatPage';
import AskMatchPage from './pages/AskMatchPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
    return (
        <AuthProvider>
            <ToastProvider>
                <BrowserRouter>
                    <Routes>
                        <Route element={<RootLayout />}>
                            <Route index element={<HomePage />} />
                            <Route path="/matches" element={<MatchesPage />} />
                            <Route path="/matches/:matchId" element={<MatchCentrePage />} />
                            <Route path="/predictions" element={<PredictionsPage />} />
                            <Route path="/leaderboard" element={<LeaderboardPage />} />
                            <Route path="/chat" element={<ChatPage />} />
                            <Route path="/ask-the-match" element={<AskMatchPage />} />

                            <Route path="/login" element={<LoginPage />} />
                            <Route path="/register" element={<RegisterPage />} />
                            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                            <Route path="/reset-password" element={<ResetPasswordPage />} />

                            <Route element={<ProtectedRoute />}>
                                <Route path="/profile" element={<ProfilePage />} />
                            </Route>

                            <Route element={<ProtectedRoute adminOnly />}>
                                <Route path="/admin" element={<AdminDashboardPage />} />
                            </Route>

                            <Route path="*" element={<NotFoundPage />} />
                        </Route>
                    </Routes>
                    <ToastViewport />
                </BrowserRouter>
            </ToastProvider>
        </AuthProvider>
    );
}
