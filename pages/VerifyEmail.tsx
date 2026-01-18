import React from 'react';
import { Link } from 'react-router-dom';
import { EnvelopeIcon } from '../components/icons';

const VerifyEmail: React.FC = () => {
    return (
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-10rem)] text-center">
            <div className="bg-dark-800 p-8 rounded-lg shadow-lg border border-dark-700 max-w-md">
                <EnvelopeIcon className="w-20 h-20 text-brand-orange-500 mx-auto mb-6" />
                <h1 className="text-3xl font-bold text-brand-orange-500 mb-4">Verifica tu Email</h1>
                <p className="text-gray-300 mb-6">
                    Hemos enviado un enlace de confirmación a tu dirección de correo electrónico. Por favor, haz clic en el enlace para activar tu cuenta.
                </p>
                <p className="text-sm text-gray-500 mb-8">
                    Si no ves el correo, revisa tu carpeta de spam.
                </p>
                <Link
                    to="/"
                    className="bg-brand-orange-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-brand-orange-600 transition-colors"
                >
                    Volver al Inicio
                </Link>
            </div>
        </div>
    );
};

export default VerifyEmail;
