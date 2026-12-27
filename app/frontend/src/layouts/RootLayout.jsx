import { Outlet } from 'react-router-dom';
import Navbar from '../components/layouts/Navbar';
import Footer from '../components/layouts/Footer';

export default function RootLayout() {
    return (
        <div className="flex min-h-screen flex-col">
            <Navbar />
            <Outlet />
            <Footer />
        </div>
    );
}