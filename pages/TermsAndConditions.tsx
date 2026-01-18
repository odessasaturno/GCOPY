import React from 'react';
import { useNavigate } from 'react-router-dom';

const TermsAndConditions: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="py-6 text-gray-300">
            <h1 className="text-3xl font-bold text-brand-orange-500 mb-6">Términos y Condiciones</h1>

            <div className="space-y-6 bg-dark-800 p-6 rounded-lg border border-dark-700 prose prose-invert max-w-none prose-a:text-brand-orange-500">
                <h2>1. Aceptación de los Términos</h2>
                <p>Al acceder y utilizar Goryhub (el "Servicio"), usted acepta y se compromete a estar sujeto a los términos y disposiciones de este acuerdo. Además, al utilizar estos servicios particulares, usted estará sujeto a cualquier guía o regla publicada aplicable a dichos servicios. Cualquier participación en este servicio constituirá la aceptación de este acuerdo.</p>
                
                <h2>2. Conducta del Usuario</h2>
                <p>Usted se compromete a no utilizar el Servicio para publicar o transmitir cualquier material que sea a sabiendas falso y/o difamatorio, inexacto, abusivo, vulgar, odioso, acosador, obsceno, profano, de orientación sexual, amenazante, invasivo de la privacidad de una persona, o que viole cualquier ley.</p>
                
                <h2>3. Contenido</h2>
                <p>Usted es el único responsable del contenido que publique, cargue, enlace o ponga a disposición de cualquier otra forma a través del Servicio. Usted acepta que podemos, pero no estamos obligados a, eliminar o modificar cualquier contenido por cualquier motivo, incluido el contenido que consideremos que viola estos Términos o nuestras políticas.</p>

                <h2>4. Terminación</h2>
                <p>Podemos cancelar o suspender el acceso a nuestro Servicio de inmediato, sin previo aviso ni responsabilidad, por cualquier motivo, incluido, entre otros, si usted incumple los Términos.</p>
            </div>

            <div className="mt-8 text-center">
                <button
                    onClick={() => navigate(-1)}
                    className="bg-dark-700 text-white font-bold py-2 px-6 rounded-lg hover:bg-dark-600 transition-colors"
                >
                    Volver
                </button>
            </div>
        </div>
    );
};

export default TermsAndConditions;
