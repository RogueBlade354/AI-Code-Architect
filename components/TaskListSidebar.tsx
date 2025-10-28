import React, { useState, FormEvent } from 'react';
import useLocalStorage from '../hooks/useLocalStorage';
import { type Task } from '../types';
import { TrashIcon, PlusIcon } from './icons';

interface TaskListSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const TaskItem: React.FC<{ task: Task; onToggle: (id: string) => void; onDelete: (id: string) => void; }> = ({ task, onToggle, onDelete }) => {
  return (
    <li className="flex items-center gap-3 p-2 bg-slate-800/50 rounded-md">
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        className="form-checkbox h-5 w-5 rounded bg-slate-700 border-slate-600 text-cyan-500 focus:ring-cyan-600"
      />
      <span className={`flex-1 text-sm ${task.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
        {task.text}
      </span>
      <button
        onClick={() => onDelete(task.id)}
        className="p-1 text-slate-500 hover:text-red-400 rounded-full transition-colors"
        aria-label={`Delete task: ${task.text}`}
      >
        <TrashIcon />
      </button>
    </li>
  );
};

const TaskListSidebar: React.FC<TaskListSidebarProps> = ({ isOpen, onClose }) => {
  const [tasks, setTasks] = useLocalStorage<Task[]>('ai-coding-duo-tasks', []);
  const [newTaskText, setNewTaskText] = useState('');

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    const newTask: Task = {
      id: Date.now().toString(),
      text: newTaskText.trim(),
      completed: false,
    };
    setTasks(prevTasks => [newTask, ...prevTasks]);
    setNewTaskText('');
  };

  const handleToggleTask = (id: string) => {
    setTasks(prevTasks =>
      prevTasks.map(task =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prevTasks => prevTasks.filter(task => task.id !== id));
  };

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/60 z-30 transition-opacity ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed top-0 right-0 h-full w-full max-w-sm bg-slate-900 shadow-2xl z-40 transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-list-heading"
      >
        <div className="h-full flex flex-col glass-card">
            <header className="flex items-center justify-between p-4 border-b border-slate-800">
                <h2 id="task-list-heading" className="text-lg font-semibold text-white">My Tasks</h2>
                <button 
                    onClick={onClose}
                    className="p-1 text-slate-400 hover:text-white rounded-full"
                    aria-label="Close task list"
                >
                     <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </header>

            <div className="flex-1 p-4 overflow-y-auto">
                <ul className="space-y-2">
                    {tasks.map(task => (
                        <TaskItem key={task.id} task={task} onToggle={handleToggleTask} onDelete={handleDeleteTask} />
                    ))}
                    {tasks.length === 0 && (
                        <p className="text-center text-slate-500 pt-8">Your task list is empty.</p>
                    )}
                </ul>
            </div>
            
            <footer className="p-4 border-t border-slate-800">
                <form onSubmit={handleAddTask} className="flex gap-2">
                    <input
                        type="text"
                        value={newTaskText}
                        onChange={(e) => setNewTaskText(e.target.value)}
                        placeholder="Add a new task..."
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
                    />
                    <button
                        type="submit"
                        className="flex items-center justify-center gap-1.5 bg-cyan-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors"
                        disabled={!newTaskText.trim()}
                        aria-label="Add new task"
                    >
                        <PlusIcon />
                        Add
                    </button>
                </form>
            </footer>
        </div>
      </aside>
    </>
  );
};

export default TaskListSidebar;
