
import { useEffect } from 'react';
import { useProjectStore } from '../store/useProjectStore';
import { useUIStore } from '../store/useUIStore';
import { generateSpriteSheet, refineSpriteSheet } from '../services/geminiService';

export const useAppController = () => {
  const { importSheet, activeSheet } = useProjectStore();
  const { 
      prompt, 
      commandMode, 
      selectedModel, 
      setGenerating, 
      setRefining,
      setCommandMode,
      addToast // Added toast
  } = useUIStore();

  // Sync command mode based on image presence
  useEffect(() => {
      if (!activeSheet && commandMode === 'edit') {
          setCommandMode('generate');
      }
  }, [activeSheet, commandMode, setCommandMode]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const base64Image = await generateSpriteSheet(prompt, selectedModel);
      await importSheet(base64Image, `Generated ${prompt.slice(0,10)}`);
      addToast('success', 'Sprite sheet generated successfully!');
    } catch (err: any) {
      console.error(err);
      let msg = "Failed to generate.";
      if (err.message?.includes("403") || err.status === 403) {
          msg = "Access Denied (403). Ensure your API Key allows this model.";
      }
      addToast('error', msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleRefine = async () => {
      if (!activeSheet) return;
      setRefining(true);
      try {
          const newImageBase64 = await refineSpriteSheet(activeSheet.data, prompt);
          await importSheet(newImageBase64, `${activeSheet.name} (Refined)`);
          addToast('success', 'Refinement complete!');
      } catch (e: any) {
          addToast('error', "Refinement failed: " + e.message);
      } finally {
          setRefining(false);
      }
  };

  const handleUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
        addToast('error', 'Invalid file type. Please upload an image.');
        return;
    }
    const reader = new FileReader();
    reader.onload = async (e) => {
        if (e.target?.result) {
             await importSheet(e.target.result as string, file.name);
             addToast('success', `Imported ${file.name}`);
             if (commandMode === 'generate') {
                 setCommandMode('edit');
             }
        }
    };
    reader.readAsDataURL(file);
  };

  const handleAction = commandMode === 'generate' ? handleGenerate : handleRefine;

  return {
      handleAction,
      handleUpload
  };
};
