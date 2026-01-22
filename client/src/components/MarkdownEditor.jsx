import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import { useEffect, useState } from 'react';
import { Save, Sparkles } from 'lucide-react';

function MarkdownEditor({ initialContent, onSave }) {
  const [wordCount, setWordCount] = useState(0);
  const [xpAnimation, setXpAnimation] = useState(false);
  const [lastWordCount, setLastWordCount] = useState(0);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Start writing your story...',
      }),
      CharacterCount,
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: 'prose-editor',
      },
    },
    onUpdate: ({ editor }) => {
      const words = editor.storage.characterCount.words();
      setWordCount(words);

      // Show XP animation every 100 words
      if (words > 0 && words % 100 === 0 && words !== lastWordCount) {
        setXpAnimation(true);
        setLastWordCount(words);
        setTimeout(() => setXpAnimation(false), 500);
      }
    },
  });

  useEffect(() => {
    if (editor && initialContent !== editor.getHTML()) {
      editor.commands.setContent(initialContent);
      const words = editor.storage.characterCount.words();
      setWordCount(words);
      setLastWordCount(words);
    }
  }, [initialContent]);

  const handleSave = () => {
    if (editor) {
      const content = editor.getHTML();
      onSave(content);
    }
  };

  if (!editor) {
    return <div>Loading editor...</div>;
  }

  return (
    <div className="relative">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-4 p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`px-3 py-1 rounded ${editor.isActive('bold') ? 'bg-ink-600 text-white' : 'bg-white'}`}
          >
            B
          </button>
          <button
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`px-3 py-1 rounded italic ${editor.isActive('italic') ? 'bg-ink-600 text-white' : 'bg-white'}`}
          >
            I
          </button>
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`px-3 py-1 rounded ${editor.isActive('heading') ? 'bg-ink-600 text-white' : 'bg-white'}`}
          >
            H
          </button>
        </div>

        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            {wordCount} words
          </span>
          <button onClick={handleSave} className="btn btn-primary flex items-center space-x-2">
            <Save className="w-4 h-4" />
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Editor */}
      <div className="relative min-h-[500px] border border-gray-200 rounded-lg p-6 bg-white">
        <EditorContent editor={editor} />

        {/* XP Animation */}
        {xpAnimation && (
          <div className="absolute top-4 right-4 flex items-center space-x-2 text-ink-600 font-bold xp-pulse">
            <Sparkles className="w-6 h-6" />
            <span>+10 XP</span>
          </div>
        )}
      </div>

      {/* Word Count Progress Bar */}
      <div className="mt-4">
        <div className="flex justify-between text-sm text-gray-600 mb-1">
          <span>Writing Progress</span>
          <span>{wordCount} words</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="ink-bar h-2 rounded-full transition-all duration-300"
            style={{ width: `${Math.min((wordCount / 2000) * 100, 100)}%` }}
          />
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Goal: 2000 words per chapter
        </p>
      </div>
    </div>
  );
}

export default MarkdownEditor;
