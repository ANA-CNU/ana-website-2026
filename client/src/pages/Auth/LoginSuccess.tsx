import React, { useEffect } from 'react';
import { useNavigate } from 'react-router';
import api from '../../lib/axios';
import { useAuthStore } from '../../store/useAuthStore';

const LoginSuccess: React.FC = () => {
    const { login } = useAuthStore();
    const navigate = useNavigate();

    useEffect(() => {
        api.post('/api/auth/refresh')
            .then(res => {
                if (res.data.success) {
                    login(res.data.accessToken);
                    navigate('/');
                } else {
                    navigate('/login');
                }
            })
            .catch(() => navigate('/login'));
    }, [login, navigate]);

    return (
        <div className="flex justify-center items-center min-h-screen">
            <span className="loading loading-spinner loading-lg"></span>
        </div>
    );
};

export default LoginSuccess;
