import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageContainer from '../components/layouts/PageContainer';
import { buttonStyles } from '../components/common/Button';

export default function NotFoundPage() {
    return (
        <PageContainer className="grid min-h-[65vh] place-items-center text-center">
            <div>
                <p className="font-display text-7xl font-extrabold text-primary">404</p>
                <h1 className="mt-4 font-display text-3xl font-bold">This page is off the field</h1>
                <p className="mt-3 text-muted">The requested route does not exist.</p>
                <Link to="/" className={buttonStyles({ className: 'mt-7' })}>
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Return home
                </Link>
            </div>
        </PageContainer>
    );
}