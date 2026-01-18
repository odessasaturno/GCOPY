import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ThreadBlock } from '../types';
import { PlusIcon, TrashIcon, ArrowUpIcon, ArrowDownIcon, TextIcon, ImageIcon } from '../components/icons';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';

const categories = ['Amor Youtuber', 'Gory', 'Bagrezuko', 'Goryhub', 'General'];

type BlockWithFile = ThreadBlock & { file?: File };

const CreateThread: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showAlert } = useModal();

  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(null);
  const [blocks, setBlocks] = useState<BlockWithFile[]>([{ type: 'text', content: '' }]);
  const [loading, setLoading] = useState(false);
  
  const handleCoverImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCoverImage(file);
      setCoverImagePreview(URL.createObjectURL(file));
    }
  };

  const handleNextStep = () => {
    if (title && description && coverImage && category) {
      setStep(2);
    } else {
      showAlert('Por favor, rellena todos los campos obligatorios: Título, Descripción, Categoría e Imagen de Portada.', 'Campos Incompletos');
    }
  };

  const handleBlockChange = (index: number, content: string) => {
    const newBlocks = blocks.map((block, i) => (i === index ? { ...block, content } : block));
    setBlocks(newBlocks);
  };

  const addBlock = (type: 'text' | 'image', index: number) => {
    const newBlock: BlockWithFile = { type, content: '' };
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    setBlocks(newBlocks);
  };
  
  const removeBlock = (index: number) => {
    if (blocks.length > 1) {
        setBlocks(blocks.filter((_, i) => i !== index));
    } else {
        showAlert("Debes tener al menos un bloque de contenido.");
    }
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === blocks.length - 1)) return;
    const newBlocks = [...blocks];
    const block = newBlocks.splice(index, 1)[0];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    newBlocks.splice(newIndex, 0, block);
    setBlocks(newBlocks);
  };

  const handleImageUpload = (index: number, file: File) => {
    const newBlocks = [...blocks];
    newBlocks[index].content = URL.createObjectURL(file);
    newBlocks[index].file = file;
    setBlocks(newBlocks);
  };
  
  const uploadFile = async (file: File, path: string) => {
    const { error } = await supabase.storage.from('threads').upload(path, file);
    if (error) throw error;
    const { data } = supabase.storage.from('threads').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
        showAlert("Debes iniciar sesión para crear un hilo.", "Acción Requerida");
        return;
    }
    setLoading(true);

    try {
        const coverPath = `public/covers/${user.id}-${Date.now()}`;
        const coverImageUrl = await uploadFile(coverImage!, coverPath);

        const processedBlocks = await Promise.all(blocks.map(async (block, index) => {
            if (block.type === 'image' && block.file) {
                const blockPath = `public/content/${user.id}-${Date.now()}-${index}`;
                const imageUrl = await uploadFile(block.file, blockPath);
                return { type: 'image', content: imageUrl };
            }
            return { type: block.type, content: block.content };
        }));

        const { data, error } = await supabase.from('threads').insert({
            title, description, category, user_id: user.id,
            cover_image_url: coverImageUrl,
            content: processedBlocks,
        }).select().single();

        if (error) throw error;
        
        showAlert("¡Hilo creado con éxito!");
        navigate(`/thread/${data.id}`);

    } catch (error: any) {
        showAlert('No se pudo crear el hilo.', 'Error');
        console.error(error.message);
    } finally {
        setLoading(false);
    }
  };

  const StepIndicator = () => (
    <div className="mb-8 flex justify-center"><ol className="flex items-center space-x-4"><li><div className={`flex items-center ${step >= 1 ? 'text-brand-orange-500' : 'text-gray-500'}`}><span className={`flex items-center justify-center w-8 h-8 border ${step >= 1 ? 'border-brand-orange-500' : 'border-gray-600'} rounded-full shrink-0`}>1</span><span className="ml-2">Detalles</span></div></li><li className={`h-px w-16 ${step > 1 ? 'bg-brand-orange-500' : 'bg-gray-600'}`}></li><li><div className={`flex items-center ${step >= 2 ? 'text-brand-orange-500' : 'text-gray-500'}`}><span className={`flex items-center justify-center w-8 h-8 border ${step >= 2 ? 'border-brand-orange-500' : 'border-gray-600'} rounded-full shrink-0`}>2</span><span className="ml-2">Contenido</span></div></li></ol></div>
  );
  
  const AddBlockMenu: React.FC<{ onAdd: (type: 'text' | 'image') => void }> = ({ onAdd }) => (
    <div className="my-2 flex justify-center"><div className="relative group"><button type="button" className="p-2 bg-dark-700 rounded-full text-gray-400 hover:bg-brand-orange-500 hover:text-white transition-all opacity-50 hover:opacity-100"><PlusIcon className="w-5 h-5" /></button><div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-40 bg-dark-800 border border-dark-700 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto z-20"><button onClick={() => onAdd('text')} className="w-full flex items-center px-3 py-2 text-sm text-left text-gray-300 hover:bg-dark-700"><TextIcon className="w-4 h-4 mr-2" /> Texto</button><button onClick={() => onAdd('image')} className="w-full flex items-center px-3 py-2 text-sm text-left text-gray-300 hover:bg-dark-700"><ImageIcon className="w-4 h-4 mr-2" /> Imagen</button></div></div></div>
  );

  return (
    <div className="py-6 min-h-[calc(100vh-10rem)] flex flex-col">
      <h1 className="text-3xl font-bold text-brand-orange-500 mb-2 text-center">Crear un Nuevo Hilo</h1>
      <p className="text-gray-400 text-center mb-6">Da vida a tu historia, paso a paso.</p>
      <StepIndicator />
      <form onSubmit={handleSubmit} className="space-y-6 flex-grow flex flex-col">
        {step === 1 && (
          <div className="bg-dark-800 p-6 rounded-lg border border-dark-700 animate-fade-in flex-grow flex flex-col justify-between">
            <div className="space-y-6">
              <div><label htmlFor="coverImage" className="block text-gray-300 mb-2 font-semibold">Miniatura / Imagen de Portada *</label><div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dark-700 border-dashed rounded-md hover:border-brand-orange-500 transition-colors">{coverImagePreview ? (<div className="relative w-full"><img src={coverImagePreview} alt="Cover preview" className="w-full h-auto object-cover rounded-md" /><label htmlFor="coverImage" className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center text-white font-semibold cursor-pointer opacity-0 hover:opacity-100 transition-opacity">Cambiar Imagen</label><input id="coverImage" name="coverImage" type="file" accept="image/*" className="sr-only" onChange={handleCoverImageChange} /></div>) : (<div className="space-y-1 text-center py-8"><ImageIcon className="mx-auto h-12 w-12 text-gray-500" /><div className="flex text-sm text-gray-400"><label htmlFor="coverImage" className="relative cursor-pointer bg-dark-800 rounded-md font-medium text-brand-orange-500 hover:text-brand-orange-600 focus-within:outline-none"><span>Sube un archivo</span><input id="coverImage" name="coverImage" type="file" accept="image/*" className="sr-only" onChange={handleCoverImageChange} required /></label><p className="pl-1">o arrástralo aquí</p></div><p className="text-xs text-gray-500">PNG, JPG, GIF hasta 10MB</p></div>)}</div></div>
              <div><label htmlFor="title" className="block text-gray-300 mb-2 font-semibold">Título *</label><input id="title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500" placeholder="Un título atractivo para tu hilo" /></div>
              <div><label htmlFor="description" className="block text-gray-300 mb-2 font-semibold">Descripción *</label><input id="description" type="text" value={description} onChange={(e) => setDescription(e.target.value)} required className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500" placeholder="Un breve resumen de tu hilo" /></div>
               <div><label htmlFor="category" className="block text-gray-300 mb-2 font-semibold">Categoría *</label><select id="category" value={category} onChange={(e) => setCategory(e.target.value)} required className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500"><option value="" disabled>Selecciona una categoría</option>{categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select></div>
            </div>
            <div className="mt-6 text-right"><button type="button" onClick={handleNextStep} className="bg-brand-orange-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-brand-orange-600 transition-colors">Siguiente &rarr;</button></div>
          </div>
        )}
        {step === 2 && (
          <div className="animate-fade-in flex-grow flex flex-col justify-between">
            <div className="bg-dark-800 p-4 sm:p-6 rounded-lg border border-dark-700">
                {blocks.map((block, index) => (
                    <div key={index} className="relative group">
                        <div className="absolute top-2 right-2 flex items-center space-x-1 bg-dark-900 bg-opacity-80 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity z-10"><button type="button" onClick={() => moveBlock(index, 'up')} disabled={index === 0} className="p-1 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"><ArrowUpIcon className="w-4 h-4" /></button><button type="button" onClick={() => moveBlock(index, 'down')} disabled={index === blocks.length - 1} className="p-1 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"><ArrowDownIcon className="w-4 h-4" /></button><button type="button" onClick={() => removeBlock(index)} className="p-1 text-red-500 hover:text-red-400"><TrashIcon className="w-4 h-4"/></button></div>
                        {block.type === 'text' ? (<textarea placeholder="Escribe algo increíble..." value={block.content} onChange={(e) => handleBlockChange(index, e.target.value)} className="w-full bg-transparent p-2 text-gray-300 focus:outline-none min-h-[120px] resize-none focus:bg-dark-900 rounded-md"/>) : (<div className="bg-dark-900 p-3 rounded-lg my-2">{block.content ? (<img src={block.content} alt="preview" className="rounded-lg w-full h-auto object-cover"/>) : (<div className="flex justify-center items-center py-10"><label className="cursor-pointer bg-dark-700 text-white font-bold py-2 px-4 rounded-lg hover:bg-dark-600 transition-colors">Subir Imagen<input type="file" accept="image/*" onChange={(e) => e.target.files && handleImageUpload(index, e.target.files[0])} className="hidden"/></label></div>)}</div>)}
                        <AddBlockMenu onAdd={(type) => addBlock(type, index)} />
                    </div>
                ))}
            </div>
            <div className="mt-6 flex justify-between items-center"><button type="button" onClick={() => setStep(1)} className="bg-dark-700 text-white font-bold py-3 px-6 rounded-lg hover:bg-dark-600 transition-colors">&larr; Anterior</button><button type="submit" disabled={loading} className="bg-brand-orange-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-brand-orange-600 transition-colors text-lg">{loading ? 'Publicando...' : 'Publicar Hilo'}</button></div>
          </div>
        )}
      </form>
    </div>
  );
};

export default CreateThread;