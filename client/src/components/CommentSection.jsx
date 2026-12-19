import { useState } from 'react';
import { MessageSquare, Pencil, Send, Trash2 } from 'lucide-react';
import Avatar from './ui/Avatar';
import { RoleBadge } from './ui/Badge';
import Button from './ui/Button';
import { Alert } from './ui/Feedback';
import { addComment, deleteComment, updateComment } from '../services/commentService';
import { useAuth } from '../context/AuthContext';
import { canManageComment } from '../utils/permissions';
import { extractApiError, formatDateTime, formatRelativeTime } from '../utils/formatters';

export default function CommentSection({ issueId, comments = [], onChanged }) {
  const { user } = useAuth();
  const [newBody, setNewBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingBody, setEditingBody] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newBody.trim()) return;
    setError('');
    setPosting(true);
    try {
      await addComment(issueId, newBody.trim());
      setNewBody('');
      await onChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to post comment.'));
    } finally {
      setPosting(false);
    }
  };

  const handleSaveEdit = async (commentId) => {
    if (!editingBody.trim()) return;
    setError('');
    setSavingEdit(true);
    try {
      await updateComment(commentId, editingBody.trim());
      setEditingId(null);
      setEditingBody('');
      await onChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update comment.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (commentId) => {
    setError('');
    setDeletingId(commentId);
    try {
      await deleteComment(commentId);
      await onChanged();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete comment.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-card">
      <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5">
        <MessageSquare className="h-4 w-4 text-slate-500" />
        <h2 className="text-sm font-semibold text-slate-900">
          Discussion <span className="ml-1 text-slate-400">({comments.length})</span>
        </h2>
      </div>

      <div className="space-y-4 p-5">
        {error && <Alert variant="error" message={error} />}

        {comments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 py-6 text-center text-xs text-slate-500">
            No comments yet. Share reproduction findings, mitigation steps, or review notes below.
          </p>
        ) : (
          <ul className="space-y-4">
            {comments.map((comment) => {
              const manageable = canManageComment(user, comment);
              const isEditing = editingId === comment._id;

              return (
                <li
                  key={comment._id}
                  className="rounded-lg border border-slate-200/80 bg-slate-50/40 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={comment.author?.name} size="sm" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {comment.author?.name || 'Unknown user'}
                          </span>
                          <RoleBadge role={comment.author?.role} />
                        </div>
                        <p
                          className="text-[11px] text-slate-500"
                          title={formatDateTime(comment.createdAt)}
                        >
                          {formatRelativeTime(comment.createdAt)}
                          {comment.isEdited && <span className="ml-1 italic">(edited)</span>}
                        </p>
                      </div>
                    </div>

                    {manageable && !isEditing && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(comment._id);
                            setEditingBody(comment.body);
                          }}
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                          aria-label="Edit comment"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === comment._id}
                          onClick={() => handleDelete(comment._id)}
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="mt-3 space-y-2">
                      <textarea
                        rows={3}
                        value={editingBody}
                        onChange={(e) => setEditingBody(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setEditingId(null);
                            setEditingBody('');
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          loading={savingEdit}
                          onClick={() => handleSaveEdit(comment._id)}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                      {comment.body}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={handleAdd} className="border-t border-slate-100 pt-4">
          <label htmlFor="new-comment" className="mb-1.5 block text-xs font-semibold text-slate-700">
            Add a comment
          </label>
          <textarea
            id="new-comment"
            rows={3}
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            placeholder="Write an update, RCA note, or question..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
          <div className="mt-2 flex justify-end">
            <Button type="submit" size="sm" loading={posting} disabled={!newBody.trim()}>
              <Send className="h-3.5 w-3.5" />
              Post Comment
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
