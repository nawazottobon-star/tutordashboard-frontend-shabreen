import { useState, useEffect } from 'react';
import { Module, SubModule, ContentBlock, Asset, QuizQuestion } from '../components/content-management/types';
import { INITIAL_MODULES } from '../components/content-management/mockData';

const generateId = () => Math.random().toString(36).substring(2, 9);

export const useCourseBuilder = (complexity: string, initialModules?: Module[]) => {
  const expectedModuleCount = complexity === 'advanced' ? 6 : 3;

  const [modules, setModules] = useState<Module[]>(initialModules || INITIAL_MODULES);
  const [activeSubModuleId, setActiveSubModuleId] = useState<string | null>(null);

  // Sync with initialModules when they are loaded asynchronously
  useEffect(() => {
    if (initialModules) {
      setModules(initialModules);
    }
  }, [initialModules]);

  const activeSubModule = modules.flatMap(m => m.subModules).find(s => s.id === activeSubModuleId) || null;
  const activeModule = modules.find(m => m.subModules.some(s => s.id === activeSubModuleId)) || null;

  const addModule = () => {
    if (modules.length >= expectedModuleCount) {
      alert(`Cannot exceed ${expectedModuleCount} modules for a ${complexity} course.`);
      return;
    }
    const overviewSub: SubModule = {
      id: generateId(),
      title: 'Module Overview',
      type: 'learning',
      content: []
    };
    const finalQuizSub: SubModule = {
      id: generateId(),
      title: 'Module Final Assessment',
      type: 'learning',
      isModuleQuiz: true,
      content: [
        {
          id: generateId(),
          type: 'quiz',
          title: 'Final Assessment',
          content: JSON.stringify({ questions: [] })
        }
      ]
    };
    const newModule: Module = {
      id: generateId(),
      title: `Module ${modules.length + 1}`,
      subModules: [overviewSub, finalQuizSub]
    };
    setModules([...modules, newModule]);
  };

  const deleteModule = (id: string) => {
    setModules(prev => prev.filter(m => m.id !== id));
  };

  const addSubModule = (moduleId: string, type: "learning", isModuleQuiz: boolean = false) => {
    setModules(prev => prev.map(mod => {
      if (mod.id !== moduleId) return mod;
      const newSub: SubModule = {
        id: generateId(),
        title: isModuleQuiz ? 'Module Final Assessment' : 'New Material',
        type: 'learning',
        isModuleQuiz,
        content: isModuleQuiz ? [
          {
            id: generateId(),
            type: 'quiz',
            title: 'Assessment',
            content: JSON.stringify({ questions: [] })
          }
        ] : []
      };
      const finalQuizIndex = mod.subModules.findIndex(s => s.isModuleQuiz);
      let newSubModules;
      if (finalQuizIndex !== -1 && !isModuleQuiz) {
        // Insert before the final assessment
        newSubModules = [...mod.subModules];
        newSubModules.splice(finalQuizIndex, 0, newSub);
      } else {
        // Append to the end
        newSubModules = [...mod.subModules, newSub];
      }
      return { ...mod, subModules: newSubModules };
    }));
  };

  const deleteSubModule = (modId: string, subId: string) => {
    setModules(prev => prev.map(m => m.id === modId ? { ...m, subModules: m.subModules.filter(s => s.id !== subId) } : m));
  };

  const reorderSubModules = (modId: string, newSubs: SubModule[]) => {
    setModules(prev => prev.map(m => m.id === modId ? { ...m, subModules: newSubs } : m));
  };

  const updateTitle = (id: string, newTitle: string, isModule: boolean) => {
    setModules(prev => prev.map(m => {
      if (isModule && m.id === id) return { ...m, title: newTitle };
      return {
        ...m,
        subModules: m.subModules.map(s => s.id === id ? { ...s, title: newTitle } : s)
      };
    }));
  };

  const addContentBlock = (type: ContentBlock["type"], asset?: Asset) => {
    if (!activeSubModuleId) return;
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => {
        if (s.id !== activeSubModuleId) return s;
        const newBlock: ContentBlock = {
          id: generateId(),
          type,
          title: asset ? asset.title : `New ${type.charAt(0).toUpperCase() + type.slice(1)} Block`,
          assetId: asset?.id || null,
          content: type === 'material' ? '## Welcome To The Lesson' : ''
        };
        return { ...s, content: [...s.content, newBlock] };
      })
    })));
  };

  const removeBlock = (blockId: string) => {
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => ({
        ...s,
        content: s.content.filter(b => b.id !== blockId)
      }))
    })));
  };

  const linkVideoToSubModule = (asset: Asset | null) => {
    if (!activeSubModuleId) return;
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => s.id === activeSubModuleId ? { ...s, videoAssetId: asset?.id || undefined } : s)
    })));
  };

  const linkAsset = (blockId: string, asset: Asset | null) => {
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => ({
        ...s,
        content: s.content.map(b => {
          if (b.id !== blockId) return b;

          if (b.type === 'material' && asset?.type === 'image') {
            let sections: any[] = [];
            try {
              if (b.content) {
                const parsed = JSON.parse(b.content);
                if (Array.isArray(parsed)) sections = parsed;
                else sections = [{ id: 'legacy', type: 'text', value: b.content }];
              }
            } catch (e) {
              if (b.content) sections = [{ id: 'legacy', type: 'text', value: b.content }];
            }

            const newSection = {
              id: Math.random().toString(36).substring(2, 9),
              type: 'image',
              assetId: asset.id
            };

            return { ...b, content: JSON.stringify([...sections, newSection]) };
          }

          return { ...b, assetId: asset?.id || null };
        })
      }))
    })));
  };

  const updateQuizData = (subId: string, newData: { questions: QuizQuestion[] }) => {
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => s.id === subId ? { ...s, quizData: newData } : s)
    })));
  };

  const updateBlockContent = (blockId: string, content: string) => {
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => ({
        ...s,
        content: s.content.map(b => b.id === blockId ? { ...b, content } : b)
      }))
    })));
  };

  const linkSlidesToSubModule = (asset: Asset | null) => {
    if (!activeSubModuleId) return;
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => s.id === activeSubModuleId ? { ...s, slidesAssetId: asset?.id || undefined } : s)
    })));
  };

  const updateBlockTitle = (blockId: string, title: string) => {
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => ({
        ...s,
        content: s.content.map(b => b.id === blockId ? { ...b, title } : b)
      }))
    })));
  };

  const moveBlock = (subModuleId: string, blockId: string, direction: 'up' | 'down') => {
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => {
        if (s.id !== subModuleId) return s;
        const newContent = [...s.content];
        const index = newContent.findIndex(b => b.id === blockId);
        if (index === -1) return s;
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= newContent.length) return s;
        [newContent[index], newContent[targetIndex]] = [newContent[targetIndex], newContent[index]];
        return { ...s, content: newContent };
      })
    })));
  };

  return {
    modules,
    setModules,
    activeSubModuleId,
    setActiveSubModuleId,
    activeModule,
    activeSubModule,
    expectedModuleCount,
    addModule,
    deleteModule,
    addSubModule,
    deleteSubModule,
    reorderSubModules,
    updateTitle,
    addContentBlock,
    removeBlock,
    linkVideoToSubModule,
    linkSlidesToSubModule,
    linkAsset,
    updateQuizData,
    updateBlockContent,
    updateBlockTitle,
    moveBlock
  };
};
