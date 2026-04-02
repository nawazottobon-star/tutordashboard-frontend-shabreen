import { useState } from 'react';
import { Module, SubModule, ContentBlock, Asset, QuizQuestion } from '../components/content-management/types';
import { INITIAL_MODULES } from '../components/content-management/mockData';

const generateId = () => Math.random().toString(36).substring(2, 9);

export const useCourseBuilder = (complexity: string) => {
  const expectedModuleCount = complexity === 'advanced' ? 6 : 3;

  const [modules, setModules] = useState<Module[]>(INITIAL_MODULES);
  const [activeSubModuleId, setActiveSubModuleId] = useState<string | null>(null);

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
      type: 'quiz',
      isModuleQuiz: true,
      content: [],
      quizData: { questions: [] }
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

  const addSubModule = (moduleId: string, type: "learning" | "quiz", isModuleQuiz: boolean = false) => {
    setModules(prev => prev.map(mod => {
      if (mod.id !== moduleId) return mod;
      const newSub: SubModule = {
        id: generateId(),
        title: type === 'learning' ? 'New Material' : (isModuleQuiz ? 'Module Final Assessment' : 'Lesson Quiz'),
        type,
        isModuleQuiz,
        content: [],
        quizData: type === 'quiz' ? { questions: [] } : undefined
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

  const linkVideoToSubModule = (asset: Asset) => {
    if (!activeSubModuleId) return;
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => s.id === activeSubModuleId ? { ...s, videoAssetId: asset.id } : s)
    })));
  };

  const linkAsset = (blockId: string, asset: Asset | null) => {
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => ({
        ...s,
        content: s.content.map(b => b.id === blockId ? { ...b, assetId: asset?.id || null } : b)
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

  const linkSlidesToSubModule = (asset: Asset) => {
    if (!activeSubModuleId) return;
    setModules(prev => prev.map(m => ({
      ...m,
      subModules: m.subModules.map(s => s.id === activeSubModuleId ? { ...s, slidesAssetId: asset.id } : s)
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
    updateBlockTitle
  };
};
