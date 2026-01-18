import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Thread, ThreadBlock } from '../types';
import { PlusIcon, TrashIcon, ArrowUpIcon, ArrowDownIcon, TextIcon, ImageIcon } from '../components/icons';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../services/supabaseClient';
import { useModal } from '../hooks/useModal';

const categories = ['Amor Youtuber', 'Gory', 'Bagrezuko', 'Goryhub', 'General'];

type BlockWithFile = ThreadBlock & { file?: File };

const EditThread: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showAlert } = useModal();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [coverImagePreview, setCoverImagePreview] = useState<string | null>(null);
  const [newCoverImageFile, setNewCoverImageFile] = useState<File | null>(null);
  const [blocks, setBlocks] = useState<BlockWithFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  
  useEffect(() => {
    const fetchThread = async () => {
        if (!id) return;
        setLoading(true);
        const { data, error } = await supabase.from('threads').select('*').eq('id', id).single();
        if (error || !data) {
            console.error('Error fetching thread for editing:', error);
            navigate('/threads');
        } else {
            if (data.user_id !== user?.id) {
                showAlert("No tienes permiso para editar este hilo.", "Acceso Denegado");
                navigate('/threads');
                return;
            }
            setTitle(data.title);
            setDescription(data.description);
            setCategory(data.category || '');
            setCoverImagePreview(data.cover_image_url);
            setBlocks(data.content);
        }
        setLoading(false);
    };
    if (user) fetchThread();
  }, [id, user, navigate, showAlert]);

  const handleCoverImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setNewCoverImageFile(file);
      setCoverImagePreview(URL.createObjectURL(file));
    }
  };

  const handleBlockChange = (index: number, content: string) => {
    const newBlocks = blocks.map((block, i) => i === index ? { ...block, content } : block);
    setBlocks(newBlocks);
  };

  const addBlock = (type: 'text' | 'image', index: number) => {
    const newBlock: BlockWithFile = { type, content: '' };
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    setBlocks(newBlocks);
  };
  
  const removeBlock = (index: number) => {
    if (blocks.length > 1) setBlocks(blocks.filter((_, i) => i !== index));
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
    newBlocks[index] = { ...newBlocks[index], content: URL.createObjectURL(file), file: file };
    setBlocks(newBlocks);
  };

  const uploadFile = async (file: File, path: string) => {
    const { error } = await supabase.storage.from('threads').upload(path, file, { upsert: true });
    if (error) throw error;
    const { data } = supabase.storage.from('threads').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
        let finalCoverImageUrl = coverImagePreview;
        if (newCoverImageFile) {
            const coverPath = `public/covers/${user!.id}-${id}-${Date.now()}`;
            finalCoverImageUrl = await uploadFile(newCoverImageFile, coverPath);
        }

        const processedBlocks = await Promise.all(blocks.map(async (block, index) => {
            if (block.type === 'image' && block.file) {
                const blockPath = `public/content/${user!.id}-${id}-${Date.now()}-${index}`;
                const imageUrl = await uploadFile(block.file, blockPath);
                return { type: 'image', content: imageUrl };
            }
            return { type: block.type, content: block.content };
        }));

        const { error } = await supabase.from('threads').update({
            title, description, category,
            cover_image_url: finalCoverImageUrl,
            content: processedBlocks,
        }).eq('id', id!);

        if (error) throw error;
        
        showAlert("¡Hilo actualizado con éxito!");
        navigate(`/thread/${id}`);

    } catch (error: any) {
        showAlert('No se pudo actualizar el hilo.', 'Error');
        console.error(error.message);
    } finally {
        setLoading(false);
    }
  };

  const AddBlockMenu: React.FC<{ onAdd: (type: 'text' | 'image') => void }> = ({ onAdd }) => (
    <div className="flex items-center space-x-2"><div className="h-px flex-grow bg-dark-700"></div><div className="relative group"><button type="button" className="p-2 bg-dark-700 rounded-full text-gray-400 hover:bg-brand-orange-500 hover:text-white transition-all"><PlusIcon className="w-5 h-5" /></button><div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-40 bg-dark-800 border border-dark-700 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto"><button onClick={() => onAdd('text')} className="w-full flex items-center px-3 py-2 text-sm text-left text-gray-300 hover:bg-dark-700"><TextIcon className="w-4 h-4 mr-2" /> Text</button><button onClick={() => onAdd('image')} className="w-full flex items-center px-3 py-2 text-sm text-left text-gray-300 hover:bg-dark-700"><ImageIcon className="w-4 h-4 mr-2" /> Image</button></div></div><div className="h-px flex-grow bg-dark-700"></div></div>
  );

  if (loading) return <p className="text-center py-10">Loading editor...</p>;

  return (
    <div className="py-6 pb-24">
      <form onSubmit={handleSubmit} className="space-y-8">
        <div><label htmlFor="coverImage" className="block text-gray-300 mb-2 font-semibold text-lg">Cover Image</label><div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dark-700 border-dashed rounded-md hover:border-brand-orange-500 transition-colors">{coverImagePreview && (<div className="relative w-full"><img src={coverImagePreview} alt="Cover preview" className="w-full h-auto object-cover rounded-md" /><label htmlFor="coverImage" className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center text-white font-semibold cursor-pointer opacity-0 hover:opacity-100 transition-opacity">Change Image</label><input id="coverImage" name="coverImage" type="file" accept="image/*" className="sr-only" onChange={handleCoverImageChange} /></div>)}</div></div>
        <input id="title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full bg-transparent text-white text-4xl font-extrabold placeholder-gray-500 focus:outline-none border-none p-0"/>
        <input id="description" type="text" value={description} onChange={(e) => setDescription(e.target.value)} required className="w-full bg-transparent text-gray-400 text-lg placeholder-gray-500 focus:outline-none border-none p-0 -mt-4"/>
        <div><label htmlFor="category" className="block text-gray-300 mb-2 font-semibold text-lg">Category</label><select id="category" value={category} onChange={(e) => setCategory(e.target.value)} required className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-brand-orange-500"><option value="" disabled>Select a category</option>{categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select></div>
        <div className="space-y-2">
            {blocks.map((block, index) => (
                <div key={index} onMouseEnter={() => setHoveredIndex(index)} onMouseLeave={() => setHoveredIndex(null)} className="relative group">
                    <div className="absolute top-2 right-2 flex items-center space-x-1 bg-dark-800 bg-opacity-80 p-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity z-10"><button type="button" onClick={() => moveBlock(index, 'up')} disabled={index === 0} className="p-1 text-gray-400 hover:text-white disabled:opacity-30"><ArrowUpIcon className="w-4 h-4" /></button><button type="button" onClick={() => moveBlock(index, 'down')} disabled={index === blocks.length - 1} className="p-1 text-gray-400 hover:text-white disabled:opacity-30"><ArrowDownIcon className="w-4 h-4" /></button><button type="button" onClick={() => removeBlock(index)} className="p-1 text-red-500 hover:text-red-400"><TrashIcon className="w-4 h-4"/></button></div>
                    {block.type === 'text' ? (<textarea value={block.content} onChange={(e) => handleBlockChange(index, e.target.value)} className="w-full bg-dark-800 border-2 border-transparent focus:border-brand-orange-500 rounded-lg p-3 text-gray-300 focus:outline-none min-h-[120px] transition-colors"/>) : (<div className="bg-dark-800 p-3 rounded-lg border-2 border-transparent focus-within:border-brand-orange-500"><img src={block.content} alt="preview" className="mt-2 rounded-lg w-full h-auto object-cover"/><label className="mt-2 text-sm text-gray-400 hover:text-brand-orange-500 cursor-pointer">Change Image<input type="file" accept="image/*" onChange={(e) => e.target.files && handleImageUpload(index, e.target.files[0])} className="sr-only"/></label></div>)}
                     <div className={`my-2 transition-opacity ${hoveredIndex === index ? 'opacity-100' : 'opacity-0'}`}><AddBlockMenu onAdd={(type) => addBlock(type, index)} /></div>
                </div>
            ))}
        </div>
        <div className="fixed bottom-0 left-0 right-0 bg-dark-800 border-t border-dark-700 z-50"><div className="container mx-auto px-4 max-w-4xl h-20 flex items-center justify-end"><button type="submit" disabled={loading} className="bg-brand-orange-500 text-white font-bold py-3 px-8 rounded-lg hover:bg-brand-orange-600 transition-colors text-lg disabled:bg-dark-600">{loading ? 'Saving...' : 'Save Changes'}</button></div></div>
      </form>
    </div>
  );
};

export default EditThread;