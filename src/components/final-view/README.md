# 🎓 Student Player (Final View) Integration Guide

This guide explains how to use the standalone **Student Player** (Final View) module. This module has been extracted from the Course Builder and operates as a read-only, high-fidelity experience for students.

## 📁 Repository Structure
The module is located in `src/components/final-view/`.

```text
final-view/
├── utils/
│   └── cn.ts              # Styling utility
├── MaterialViewer.tsx     # Independent Markdown/Image viewer
├── SlideViewer.tsx        # Independent PDF/PPT viewer
├── StudentSidebar.tsx     # Read-only navigation
└── StudentPlayer.tsx      # Main Entry Point (Default Export)
```

## 🛠️ How to Use

### 1. Basic Implementation
To render a course for a student, import the `StudentPlayer` and pass the course JSON object and asset list.

```tsx
import StudentPlayer from '@/components/final-view/StudentPlayer';

function CoursePage() {
  const courseData = {
    title: "Quantum Mechanics 101",
    modules: [/* Array of modules */],
    assets: [/* Array of assets with URLs */]
  };

  return (
    <div className="h-screen w-full">
      <StudentPlayer courseData={courseData} />
    </div>
  );
}
```

### 📦 Data Requirements
The `courseData` prop expects a standard JSON structure:

| Property | Type | Description |
| :--- | :--- | :--- |
| `title` | `string` | The display name of the course. |
| `modules` | `Module[]` | Array of modules containing nested submodules and content blocks. |
| `assets` | `Asset[]` | The full library of assets (Video, PNG, PDF) used in the course. |

### 🚀 Portability Features
- **Zero Local Dependencies**: All internal logic (CN utilities, Markdown components) is self-contained. 
- **Read-Only**: No editing handles, trash icons, or drag-and-drop logic from the IDE is present in this module.
- **Responsive Layout**: Uses `react-resizable-panels` for a desktop-class IDE feel that students can resize.

## 🧪 Integration Checklist
- [ ] Ensure `lucide-react` is installed in your target project.
- [ ] Ensure `@dnd-kit/core` is NOT required (this version is DND-free).
- [ ] Ensure `framer-motion` is installed for the sidebar animations.
- [ ] Verify that your `Asset` objects have valid `url` strings.

> [!IMPORTANT]
> The Student Player uses Tailwind CSS classes. Ensure your `tailwind.config.js` is set to scan the `src/components/final-view/` directory.

> [!TIP]
> To use this in a **separate project**, simply copy the entire `final-view/` folder and its contents.
