import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Lock, CheckCircle, Circle } from 'lucide-react';
import { manuscriptAPI } from '../services/api';

function Path() {
  const { id } = useParams();
  const [manuscript, setManuscript] = useState(null);
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPath();
  }, [id]);

  const loadPath = async () => {
    try {
      const [manuscriptRes, nodesRes] = await Promise.all([
        manuscriptAPI.getOne(id),
        manuscriptAPI.getNodes(id),
      ]);
      setManuscript(manuscriptRes.data.manuscript);
      setNodes(nodesRes.data.nodes);
    } catch (error) {
      console.error('Failed to load path:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-500">Loading path...</div>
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
            <span>Back</span>
          </Link>
          <div>
            <h1 className="text-3xl font-display font-bold text-gray-900">
              Your Writing Path
            </h1>
            <p className="text-sm text-gray-600">
              {manuscript?.title}
            </p>
          </div>
        </div>
        <Link to={`/manuscripts/${id}/editor`} className="btn btn-primary">
          Open Editor
        </Link>
      </div>

      {/* Progress Overview */}
      <div className="card bg-gradient-to-r from-ink-600 to-purple-600 text-white">
        <div className="grid grid-cols-3 gap-6">
          <div>
            <p className="text-white/80 text-sm mb-1">Total Progress</p>
            <p className="text-3xl font-bold">
              {manuscript?.total_word_count?.toLocaleString() || 0} words
            </p>
          </div>
          <div>
            <p className="text-white/80 text-sm mb-1">Target</p>
            <p className="text-3xl font-bold">
              {manuscript?.target_word_count?.toLocaleString() || 0} words
            </p>
          </div>
          <div>
            <p className="text-white/80 text-sm mb-1">Completion</p>
            <p className="text-3xl font-bold">
              {Math.round((manuscript?.total_word_count / manuscript?.target_word_count) * 100) || 0}%
            </p>
          </div>
        </div>
      </div>

      {/* The Path */}
      <div className="card">
        <h2 className="text-2xl font-display font-bold text-gray-900 mb-6">
          The Manuscript Path
        </h2>
        <div className="relative">
          {/* SVG Path Background */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
            <path
              d={generatePathD(nodes.length)}
              stroke="url(#pathGradient)"
              strokeWidth="4"
              fill="none"
              strokeDasharray="10,5"
              opacity="0.3"
            />
            <defs>
              <linearGradient id="pathGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" style={{ stopColor: '#9333ea', stopOpacity: 1 }} />
                <stop offset="100%" style={{ stopColor: '#a855f7', stopOpacity: 1 }} />
              </linearGradient>
            </defs>
          </svg>

          {/* Nodes */}
          <div className="space-y-8 relative" style={{ zIndex: 1 }}>
            {nodes.map((node, index) => (
              <PathNode key={node.id} node={node} index={index} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PathNode({ node, index }) {
  const getIcon = () => {
    switch (node.status) {
      case 'completed':
        return <CheckCircle className="w-8 h-8 text-green-500" />;
      case 'active':
        return <Circle className="w-8 h-8 text-ink-600" />;
      case 'locked':
      default:
        return <Lock className="w-8 h-8 text-gray-400" />;
    }
  };

  const getTypeColor = () => {
    switch (node.type) {
      case 'lesson':
        return 'bg-blue-100 text-blue-800';
      case 'draft':
        return 'bg-purple-100 text-purple-800';
      case 'milestone':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const isLocked = node.status === 'locked';
  const isCompleted = node.status === 'completed';

  return (
    <div
      className={`flex items-start space-x-4 p-6 rounded-xl border-2 transition-all ${
        isCompleted
          ? 'bg-green-50 border-green-300'
          : isLocked
          ? 'bg-gray-50 border-gray-200 opacity-60'
          : 'bg-white border-ink-300 shadow-md'
      }`}
      style={{ marginLeft: `${(index % 3) * 80}px` }}
    >
      <div className="flex-shrink-0">{getIcon()}</div>
      <div className="flex-1">
        <div className="flex items-center space-x-2 mb-2">
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${getTypeColor()}`}>
            {node.type}
          </span>
          {isCompleted && (
            <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-800 font-medium">
              Complete
            </span>
          )}
        </div>
        <h3 className="text-lg font-display font-semibold text-gray-900 mb-1">
          {node.title}
        </h3>
        {node.description && (
          <p className="text-sm text-gray-600 mb-2">{node.description}</p>
        )}
        {node.required_word_count && (
          <div className="mt-3">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Progress</span>
              <span>
                {node.current_word_count || 0} / {node.required_word_count} words
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="ink-bar h-2 rounded-full transition-all"
                style={{
                  width: `${Math.min(
                    ((node.current_word_count || 0) / node.required_word_count) * 100,
                    100
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function generatePathD(nodeCount) {
  let d = 'M 100 50';
  for (let i = 1; i < nodeCount; i++) {
    const x = 100 + (i % 3) * 80;
    const y = 50 + i * 150;
    d += ` L ${x} ${y}`;
  }
  return d;
}

export default Path;
