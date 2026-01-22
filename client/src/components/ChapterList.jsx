import { BookOpen } from 'lucide-react';

function ChapterList({ chapters, currentChapterId, onSelectChapter }) {
  if (chapters.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500 text-sm">
        No chapters yet
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {chapters.map((chapter) => (
        <button
          key={chapter.id}
          onClick={() => onSelectChapter(chapter.id)}
          className={`w-full text-left p-3 rounded-lg transition-all ${
            currentChapterId === chapter.id
              ? 'bg-ink-600 text-white'
              : 'hover:bg-gray-100 text-gray-700'
          }`}
        >
          <div className="flex items-start space-x-2">
            <BookOpen className="w-4 h-4 mt-1 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{chapter.title}</p>
              <p className={`text-xs ${
                currentChapterId === chapter.id ? 'text-white/80' : 'text-gray-500'
              }`}>
                {chapter.word_count || 0} words
              </p>
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

export default ChapterList;
