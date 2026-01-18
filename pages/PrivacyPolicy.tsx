import React from 'react';
import { useNavigate } from 'react-router-dom';

const PrivacyPolicy: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="py-6 text-gray-300">
            <h1 className="text-3xl font-bold text-brand-orange-500 mb-6">Política de Privacidad</h1>
            
            <div className="space-y-6 bg-dark-800 p-6 rounded-lg border border-dark-700 prose prose-invert max-w-none prose-a:text-brand-orange-500">
                <h2>Información que Recopilamos</h2>
                <p>Recopilamos la información que usted nos proporciona directamente. Por ejemplo, recopilamos información cuando crea una cuenta, se suscribe, participa en cualquiera de las funciones interactivas de nuestros servicios, llena un formulario, solicita soporte al cliente o se comunica con nosotros de otra manera. Los tipos de información que podemos recopilar incluyen su nombre, dirección de correo electrónico, dirección postal, información de tarjeta de crédito y otra información de contacto o de identificación que usted decida proporcionar.</p>
                
                <h2>Cómo Usamos la Información</h2>
                <p>Podemos usar la información sobre usted para diversos fines, entre ellos:</p>
                <ul>
                    <li>Proporcionar, mantener y mejorar nuestros servicios;</li>
                    <li>Proporcionar y entregar los productos y servicios que usted solicita, procesar transacciones y enviarle información relacionada, incluidas confirmaciones y facturas;</li>
                    <li>Enviarle avisos técnicos, actualizaciones, alertas de seguridad y mensajes de soporte y administrativos;</li>
                </ul>

                <h2>Compartir Información</h2>
                <p>No compartiremos información personal sobre usted con terceros, excepto en las siguientes circunstancias limitadas: con su consentimiento; a proveedores de servicios de confianza que trabajan en nuestro nombre; para cumplir con las leyes o responder a solicitudes legales y procesos legales; para proteger los derechos y la propiedad de Goryhub, nuestros agentes, clientes y otros.</p>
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

export default PrivacyPolicy;
