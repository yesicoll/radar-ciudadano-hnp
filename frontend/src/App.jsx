import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminPanel from './pages/AdminPanel';

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/admin" element={<AdminPanel />} />
                <Route path="/admin/login" element={<AdminPanel />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
