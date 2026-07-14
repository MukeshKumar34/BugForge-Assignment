'use client';

import { use, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { 
  ArrowLeft, Plus, Calendar, Edit, Trash2, X, User as UserIcon, 
  AlertCircle, CheckSquare, Clock, ArrowRight, RefreshCw
} from 'lucide-react';
import { api } from '@/services/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Project, Task, TaskStatus, Priority, User } from '@/types';

const STATUSES: { value: TaskStatus; label: string; bg: string; text: string }[] = [
  { value: 'backlog', label: 'Backlog', bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-700 dark:text-slate-300' },
  { value: 'todo', label: 'To Do', bg: 'bg-blue-50 dark:bg-blue-950/30', text: 'text-blue-700 dark:text-blue-400' },
  { value: 'in_progress', label: 'In Progress', bg: 'bg-amber-50 dark:bg-amber-950/20', text: 'text-amber-700 dark:text-amber-400' },
  { value: 'done', label: 'Done', bg: 'bg-emerald-50 dark:bg-emerald-950/20', text: 'text-emerald-700 dark:text-emerald-400' },
];

const PRIORITIES: { value: Priority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  { value: 'medium', label: 'Medium', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  { value: 'high', label: 'High', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' },
  { value: 'urgent', label: 'Urgent', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
];

export default function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params);
  const queryClient = useQueryClient();

  // Create task modal form state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createStatus, setCreateStatus] = useState<TaskStatus>('todo');
  const [createPriority, setCreatePriority] = useState<Priority>('medium');
  const [createAssigneeId, setCreateAssigneeId] = useState('');
  const [createError, setCreateError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Edit task modal form state
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editStatus, setEditStatus] = useState<TaskStatus>('todo');
  const [editPriority, setEditPriority] = useState<Priority>('medium');
  const [editAssigneeId, setEditAssigneeId] = useState('');
  const [editError, setEditError] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // Fetch Project Details
  const { data: project, isLoading: isProjectLoading, error: projectError } = useQuery<Project>({
    queryKey: ['project', projectId],
    queryFn: () => api<Project>(`/projects/${projectId}`),
  });

  // Fetch Project Tasks
  const { data: tasks = [], isLoading: isTasksLoading, refetch: refetchTasks } = useQuery<Task[]>({
    queryKey: ['project-tasks', projectId],
    queryFn: () => api<Task[]>(`/projects/${projectId}/tasks`),
  });

  const getUniqueMembers = (): User[] => {
    if (!project) return [];
    const list: User[] = [];
    if (project.owner) list.push(project.owner);
    if (project.members) {
      project.members.forEach((m) => {
        if (!list.some((existing) => existing._id === m._id)) {
          list.push(m);
        }
      });
    }
    return list;
  };

  const members = getUniqueMembers();

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createTitle.trim()) {
      setCreateError('Title is required');
      return;
    }
    setIsCreating(true);
    setCreateError('');
    try {
      await api(`/projects/${projectId}/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          title: createTitle,
          description: createDesc,
          status: createStatus,
          priority: createPriority,
          assignee: createAssigneeId || null,
        }),
      });
      
      // Reset form
      setCreateTitle('');
      setCreateDesc('');
      setCreateStatus('todo');
      setCreatePriority('medium');
      setCreateAssigneeId('');
      setIsCreateOpen(false);

      // Invalidate queries to refresh list
      await queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create task');
    } finally {
      setIsCreating(false);
    }
  };

  const handleEditTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    if (!editTitle.trim()) {
      setEditError('Title is required');
      return;
    }
    setIsEditing(true);
    setEditError('');
    try {
      await api(`/tasks/${editingTask._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editTitle,
          description: editDesc,
          status: editStatus,
          priority: editPriority,
          assignee: editAssigneeId || null,
        }),
      });

      setEditingTask(null);

      // Invalidate queries to refresh list
      await queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update task');
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await api(`/tasks/${taskId}`, { method: 'DELETE' });
      if (editingTask?._id === taskId) {
        setEditingTask(null);
      }
      await queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete task');
    }
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDesc(task.description || '');
    setEditStatus(task.status);
    setEditPriority(task.priority);
    setEditAssigneeId(task.assignee?._id || '');
    setEditError('');
  };

  const handleQuickStatusChange = async (task: Task, newStatus: TaskStatus) => {
    try {
      await api(`/tasks/${task._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      await queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleQuickAssigneeChange = async (task: Task, newAssigneeId: string) => {
    try {
      await api(`/tasks/${task._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ assignee: newAssigneeId || null }),
      });
      await queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update assignee');
    }
  };

  if (isProjectLoading) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4 text-slate-500">
        <RefreshCw className="animate-spin text-primary" size={32} />
        <p className="text-sm font-medium">Loading project details...</p>
      </div>
    );
  }

  if (projectError || !project) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-4 text-red-500">
        <AlertCircle size={40} />
        <h2 className="text-xl font-semibold">Error Loading Project</h2>
        <p className="text-sm text-slate-500">
          {projectError instanceof Error ? projectError.message : 'Project not found or access denied.'}
        </p>
        <Link href="/projects">
          <Button variant="secondary" className="mt-4">
            <ArrowLeft className="mr-2" size={16} /> Back to Projects
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header breadcrumb & back button */}
      <div>
        <Link href="/projects" className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-primary transition-colors">
          <ArrowLeft className="mr-1" size={12} /> BACK TO PROJECTS
        </Link>
      </div>

      {/* Project overview banner */}
      <Card className="p-6 bg-gradient-to-br from-card to-slate-50/50 dark:to-slate-900/10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
                {project.key}
              </span>
              <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
            </div>
            <p className="mt-2 text-sm text-slate-500 max-w-2xl">{project.description || 'No description provided.'}</p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {/* Members bubbles */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-slate-400">MEMBERS ({members.length})</span>
              <div className="flex -space-x-2 overflow-hidden">
                {members.slice(0, 5).map((member) => (
                  <div
                    key={member._id}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border bg-muted text-xs font-semibold uppercase text-slate-600 dark:text-slate-300"
                    title={`${member.name} (${member.email})`}
                  >
                    {member.name.charAt(0)}
                  </div>
                ))}
                {members.length > 5 && (
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-full border bg-slate-200 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300">
                    +{members.length - 5}
                  </div>
                )}
              </div>
            </div>

            <Button onClick={() => setIsCreateOpen(true)} className="shadow-md">
              <Plus className="mr-2" size={16} /> New Task
            </Button>
          </div>
        </div>
      </Card>

      {/* Kanban Board columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {STATUSES.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.value);
          return (
            <div key={col.value} className="flex flex-col min-h-[500px]">
              {/* Column header */}
              <div className="flex items-center justify-between py-2 px-1 mb-3 border-b-2 border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${col.value === 'backlog' ? 'bg-slate-400' : col.value === 'todo' ? 'bg-blue-500' : col.value === 'in_progress' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                  <h3 className="font-semibold text-sm">{col.label}</h3>
                  <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs text-slate-500 font-bold">
                    {colTasks.length}
                  </span>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-6 w-6 text-slate-400 hover:text-primary"
                  onClick={() => {
                    setCreateStatus(col.value);
                    setIsCreateOpen(true);
                  }}
                >
                  <Plus size={14} />
                </Button>
              </div>

              {/* Cards list */}
              <div className="flex-1 space-y-3 bg-slate-50/50 dark:bg-slate-900/10 rounded-xl p-2 min-h-[300px]">
                {colTasks.map((task) => {
                  const currentPriority = PRIORITIES.find((p) => p.value === task.priority) || PRIORITIES[1];
                  return (
                    <Card 
                      key={task._id} 
                      className="p-4 bg-card border-slate-200/60 dark:border-slate-800/80 hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all cursor-pointer relative group"
                      onClick={() => openEditModal(task)}
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="font-medium text-sm text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                            {task.title}
                          </h4>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="opacity-0 group-hover:opacity-100 h-6 w-6 text-slate-400 hover:text-red-500 transition-opacity self-start"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTask(task._id);
                            }}
                          >
                            <Trash2 size={13} />
                          </Button>
                        </div>

                        {task.description && (
                          <p className="text-xs text-slate-400 dark:text-slate-500 line-clamp-2">
                            {task.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between mt-1 pt-2 border-t border-slate-100 dark:border-slate-900/50">
                          {/* Priority badge */}
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${currentPriority.color}`}>
                            {currentPriority.label}
                          </span>

                          {/* Quick Assignee inline selection */}
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <UserIcon size={12} className="text-slate-400" />
                            <select
                              value={task.assignee?._id || ''}
                              onChange={(e) => handleQuickAssigneeChange(task, e.target.value)}
                              className="text-xs bg-transparent border-none text-slate-500 focus:ring-0 cursor-pointer max-w-[100px] outline-none"
                            >
                              <option value="">Unassigned</option>
                              {members.map((member) => (
                                <option key={member._id} value={member._id}>
                                  {member.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Quick Status transition arrows */}
                        <div className="flex items-center justify-end gap-1 mt-1 pt-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                          <span className="text-[10px] text-slate-400 mr-2">Move:</span>
                          {STATUSES.map((statusItem) => (
                            statusItem.value !== task.status && (
                              <button
                                key={statusItem.value}
                                title={`Move to ${statusItem.label}`}
                                onClick={() => handleQuickStatusChange(task, statusItem.value)}
                                className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors hover:bg-slate-200 dark:hover:bg-slate-800 ${
                                  statusItem.value === 'done' ? 'text-emerald-500 border-emerald-200 dark:border-emerald-900' :
                                  statusItem.value === 'in_progress' ? 'text-amber-500 border-amber-200 dark:border-amber-900' :
                                  statusItem.value === 'todo' ? 'text-blue-500 border-blue-200 dark:border-blue-900' : 'text-slate-500 border-slate-200 dark:border-slate-800'
                                }`}
                              >
                                {statusItem.label.split(' ')[0]}
                              </button>
                            )
                          ))}
                        </div>
                      </div>
                    </Card>
                  );
                })}

                {colTasks.length === 0 && (
                  <div className="border border-dashed border-slate-200 dark:border-slate-800/80 rounded-xl p-6 flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                    <p>No tasks here</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE TASK MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
          <Card className="w-full max-w-lg p-6 bg-card shadow-2xl relative">
            <button
              onClick={() => setIsCreateOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-foreground transition-colors"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold mb-4">Create New Task</h2>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Title
                </label>
                <Input
                  required
                  placeholder="Task title"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Description
                </label>
                <textarea
                  placeholder="Write details about the task..."
                  value={createDesc}
                  onChange={(e) => setCreateDesc(e.target.value)}
                  className="w-full min-h-[100px] text-sm bg-card border rounded-lg p-2.5 outline-none focus:border-primary border-slate-200 dark:border-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Status
                  </label>
                  <select
                    value={createStatus}
                    onChange={(e) => setCreateStatus(e.target.value as TaskStatus)}
                    className="w-full text-sm bg-card border rounded-lg p-2.5 outline-none focus:border-primary border-slate-200 dark:border-slate-800"
                  >
                    {STATUSES.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Priority
                  </label>
                  <select
                    value={createPriority}
                    onChange={(e) => setCreatePriority(e.target.value as Priority)}
                    className="w-full text-sm bg-card border rounded-lg p-2.5 outline-none focus:border-primary border-slate-200 dark:border-slate-800"
                  >
                    {PRIORITIES.map((priority) => (
                      <option key={priority.value} value={priority.value}>
                        {priority.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Assignee
                </label>
                <select
                  value={createAssigneeId}
                  onChange={(e) => setCreateAssigneeId(e.target.value)}
                  className="w-full text-sm bg-card border rounded-lg p-2.5 outline-none focus:border-primary border-slate-200 dark:border-slate-800"
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name} ({member.email})
                    </option>
                  ))}
                </select>
              </div>

              {createError && (
                <div className="text-sm text-red-500 flex items-center gap-1.5 bg-red-50 dark:bg-red-950/20 p-2.5 rounded-lg">
                  <AlertCircle size={16} />
                  <span>{createError}</span>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? 'Creating...' : 'Create Task'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* EDIT/DETAIL TASK MODAL */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fade-in">
          <Card className="w-full max-w-lg p-6 bg-card shadow-2xl relative">
            <button
              onClick={() => setEditingTask(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-foreground transition-colors"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold mb-4">Edit Task</h2>
            <form onSubmit={handleEditTask} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Title
                </label>
                <Input
                  required
                  placeholder="Task title"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Description
                </label>
                <textarea
                  placeholder="Write details about the task..."
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full min-h-[100px] text-sm bg-card border rounded-lg p-2.5 outline-none focus:border-primary border-slate-200 dark:border-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
                    className="w-full text-sm bg-card border rounded-lg p-2.5 outline-none focus:border-primary border-slate-200 dark:border-slate-800"
                  >
                    {STATUSES.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Priority
                  </label>
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as Priority)}
                    className="w-full text-sm bg-card border rounded-lg p-2.5 outline-none focus:border-primary border-slate-200 dark:border-slate-800"
                  >
                    {PRIORITIES.map((priority) => (
                      <option key={priority.value} value={priority.value}>
                        {priority.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Assignee
                </label>
                <select
                  value={editAssigneeId}
                  onChange={(e) => setEditAssigneeId(e.target.value)}
                  className="w-full text-sm bg-card border rounded-lg p-2.5 outline-none focus:border-primary border-slate-200 dark:border-slate-800"
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name} ({member.email})
                    </option>
                  ))}
                </select>
              </div>

              {editError && (
                <div className="text-sm text-red-500 flex items-center gap-1.5 bg-red-50 dark:bg-red-950/20 p-2.5 rounded-lg">
                  <AlertCircle size={16} />
                  <span>{editError}</span>
                </div>
              )}

              <div className="flex justify-between items-center pt-2">
                <Button 
                  type="button" 
                  variant="destructive" 
                  onClick={() => handleDeleteTask(editingTask._id)}
                >
                  <Trash2 className="mr-2" size={16} /> Delete Task
                </Button>
                <div className="flex gap-3">
                  <Button type="button" variant="secondary" onClick={() => setEditingTask(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isEditing}>
                    {isEditing ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
