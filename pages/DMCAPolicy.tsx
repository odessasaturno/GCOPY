import React from 'react';
import { useNavigate } from 'react-router-dom';

const DMCAPolicy: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="py-6 text-gray-300">
            <h1 className="text-3xl font-bold text-brand-orange-500 mb-6">Política DMCA</h1>
            
            <div className="space-y-6 bg-dark-800 p-6 rounded-lg border border-dark-700 prose prose-invert max-w-none prose-a:text-brand-orange-500">
                <h2>Notificación de Infracción de Derechos de Autor</h2>
                <p>Goryhub respeta los derechos de propiedad intelectual de otros y espera que sus usuarios hagan lo mismo. De acuerdo con la Ley de Derechos de Autor del Milenio Digital (DMCA) de 1998, cuyo texto se puede encontrar en el sitio web de la Oficina de Derechos de Autor de EE. UU. en <a href="http://www.copyright.gov/legislation/dmca.pdf" target="_blank" rel="noopener noreferrer">http://www.copyright.gov/legislation/dmca.pdf</a>, Goryhub responderá rápidamente a las reclamaciones de infracción de derechos de autor cometidas utilizando el servicio de Goryhub y/o el sitio web de Goryhub (el "Sitio") si dichas reclamaciones se informan al Agente de Derechos de Autor Designado de Goryhub identificado en el aviso de muestra a continuación.</p>
                
                <h2>Contra-Notificación</h2>
                <p>Si cree que su Contenido que fue eliminado (o al que se deshabilitó el acceso) no infringe los derechos de autor, o que tiene la autorización del propietario de los derechos de autor, el agente del propietario de los derechos de autor, o de conformidad con la ley, para publicar y utilizar el material en su Contenido, puede enviar una contra-notificación que contenga la siguiente información al Agente de Derechos de Autor...</p>

                 <h2>Política de Infractores Reincidentes</h2>
                <p>Nuestra política es (i) bloquear el acceso o eliminar material que creemos de buena fe que es material protegido por derechos de autor que ha sido copiado y distribuido ilegalmente por cualquiera de nuestros anunciantes, afiliados, proveedores de contenido, miembros o usuarios; y (ii) eliminar y descontinuar el servicio a los infractores reincidentes.</p>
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

export default DMCAPolicy;
