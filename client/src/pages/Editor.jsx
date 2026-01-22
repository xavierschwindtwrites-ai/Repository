import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Plus } from 'lucide-react';
import { editorAPI, manuscriptAPI } from '../services/api';
import MarkdownEditor from '../components/MarkdownEditor';
import ChapterList from '../components/ChapterList';

function Editor() {
  const { id } = useParams();
  const [manuscript, setManuscript] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [currentChapter, setCurrentChapter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadEditor();
  }, [id]);

  const loadEditor = async () => {
    try {
      const [manuscriptRes, chaptersRes] = await Promise.all([
        manuscriptAPI.getOne(id),
        editorAPI.getChapters(id),
      ]);
      setManuscript(manuscriptRes.data.manuscript);
      setChapters(chaptersRes.data.chapters);

      if (chaptersRes.data.chapters.length > 0) {
        loadChapter(chaptersRes.data.chapters[0].id);
      }
    } catch (error) {
      console.error('Failed to load editor:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadChapter = async (chapterId) => {
    try {
      const response = await editorAPI.getChapter(chapterId);
      setCurrentChapter(response.data.chapter);
    } catch (error) {
      console.error('Failed to load chapter:', error);
    }
  };

  const handleCreateChapter = async () => {
    const title = prompt('Chapter title:');
    if (!title) return;

    try {
      const response = await editorAPI.createChapter(id, {
        title,
        position: chapters.length,
      });
      const newChapter = response.data.chapter;
      setChapters([...chapters, newChapter]);
      setCurrentChapter(newChapter);
    } catch (error) {
      console.error('Failed to create chapter:', error);
      alert('Failed to create chapter');
    }
  };

  const handleSave = async (content) => {
    if (!currentChapter) return;

    setSaving(true);
    try {
      const response = await editorAPI.updateChapter(currentChapter.id, { content });
      setCurrentChapter(response.data.chapter);

      // Update chapter in list
      setChapters(chapters.map(ch =>
        ch.id === currentChapter.id ? response.data.chapter : ch
      ));

      // Reload manuscript to get updated word count
      const manuscriptRes = await manuscriptAPI.getOne(id);
      setManuscript(manuscriptRes.data.manuscript);
    } catch (error) {
      console.error('Failed to save:', error);
      alert('Failed to save chapter');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-500">Loading editor...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link to="/dashboard" className="btn btn-outline flex items-center space-x-2">
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </Link>
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-900">
              {manuscript?.title}
            </h1>
            <p className="text-sm text-gray-600">
              {manuscript?.total_word_count?.toLocaleString() || 0} words
            </p>
          </div>
        </div>
        <Link to={`/manuscripts/${id}/path`} className="btn btn-outline">
          View Path
        </Link>
      </div>

      {/* Editor Layout */}
      <div className="grid grid-cols-12 gap-6">
        {/* Sidebar - Chapter List */}
        <div className="col-span-3">
          <div className="card sticky top-24">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-display font-semibold text-gray-900">
                Chapters
              </h2>
              <button
                onClick={handleCreateChapter}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="New chapter"
              >
                <Plus className="w-5 h-5 text-ink-600" />
              </button>
            </div>
            <ChapterList
              chapters={chapters}
              currentChapterId={currentChapter?.id}
              onSelectChapter={loadChapter}
            />
          </div>
        </div>

        {/* Main Editor */}
        <div className="col-span-9">
          {currentChapter ? (
            <div className="card">
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                <h2 className="text-xl font-display font-semibold text-gray-900">
                  {currentChapter.title}
                </h2>
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-600">
                    {currentChapter.word_count || 0} words
                  </span>
                  {saving && (
                    <span className="text-sm text-ink-600">Saving...</span>
                  )}
                </div>
              </div>
              <MarkdownEditor
                initialContent={currentChapter.content || ''}
                onSave={handleSave}
              />
            </div>
          ) : (
            <div className="card text-center py-16">
              <p className="text-gray-500 mb-4">No chapter selected</p>
              <button onClick={handleCreateChapter} className="btn btn-primary">
                Create First Chapter
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Editor;
