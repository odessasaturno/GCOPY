import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import Modal from '../components/Modal';

type ModalType = 'alert' | 'confirm';

interface ModalOptions {
  title: string;
  message: string;
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
}

interface ModalContextType {
  showAlert: (message: string, title?: string) => void;
  showConfirm: (options: Omit<ModalOptions, 'type'>) => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

interface ModalState extends ModalOptions {
  type: ModalType;
}

export const ModalProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [modalState, setModalState] = useState<ModalState | null>(null);

  const hideModal = useCallback(() => {
    setModalState(null);
  }, []);

  const showAlert = useCallback((message: string, title: string = 'Notificación') => {
    setModalState({ type: 'alert', title, message });
  }, []);

  const showConfirm = useCallback((options: Omit<ModalOptions, 'type'>) => {
    setModalState({ type: 'confirm', ...options });
  }, []);

  const handleConfirm = () => {
    if (modalState?.onConfirm) {
      modalState.onConfirm();
    }
    hideModal();
  };

  const value = { showAlert, showConfirm };

  return (
    <ModalContext.Provider value={value}>
      {children}
      {modalState && (
        <Modal 
          isOpen={!!modalState} 
          onClose={hideModal} 
          title={modalState.title}
        >
          <p className="text-gray-300 mb-6">{modalState.message}</p>
          <div className="flex justify-end space-x-4">
            {modalState.type === 'confirm' && (
              <button
                onClick={hideModal}
                className="bg-dark-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-dark-600 transition-colors"
              >
                {modalState.cancelText || 'Cancelar'}
              </button>
            )}
            <button
              onClick={modalState.type === 'confirm' ? handleConfirm : hideModal}
              className={`${
                modalState.type === 'confirm'
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-brand-orange-500 hover:bg-brand-orange-600'
              } text-white font-bold py-2 px-4 rounded-lg transition-colors`}
            >
              {modalState.type === 'confirm' ? (modalState.confirmText || 'Confirmar') : 'OK'}
            </button>
          </div>
        </Modal>
      )}
    </ModalContext.Provider>
  );
};

export const useModal = () => {
  const context = useContext(ModalContext);
  if (context === undefined) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
};