import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Heading2,
  List,
  MessageSquareQuote,
  Minus,
  Plus,
  SquareCheck,
  Trash2,
  Type,
} from 'lucide-react';
import { createSafeId } from '../lib/seedData';
import { BlockType, PageBlock, PageHorizonTag, WorkspacePage } from '../types/workspace';

interface PageEditorViewProps {
  page: WorkspacePage;
  onUpdatePage: (
    pageId: string,
    patch: Partial<Pick<WorkspacePage, 'title' | 'horizonTag' | 'dateRef' | 'blocks'>>,
    immediate?: boolean,
  ) => Promise<void>;
  onDeletePage: (pageId: string) => Promise<void>;
}

const BLOCK_TOOLS: { type: BlockType; label: string; icon: React.ReactNode }[] = [
  { type: 'heading', label: 'Heading', icon: <Heading2 className="w-3.5 h-3.5" /> },
  { type: 'text', label: 'Text', icon: <Type className="w-3.5 h-3.5" /> },
  { type: 'todo', label: 'To-Do', icon: <SquareCheck className="w-3.5 h-3.5" /> },
  { type: 'bullet', label: 'Bullet', icon: <List className="w-3.5 h-3.5" /> },
  { type: 'callout', label: 'Callout', icon: <MessageSquareQuote className="w-3.5 h-3.5" /> },
  { type: 'quote', label: 'Quote', icon: <MessageSquareQuote className="w-3.5 h-3.5" /> },
  { type: 'divider', label: 'Divider', icon: <Minus className="w-3.5 h-3.5" /> },
];

export function PageEditorView({ page, onUpdatePage, onDeletePage }: PageEditorViewProps) {
  const updateBlocks = (nextBlocks: PageBlock[], immediate = false) => {
    void onUpdatePage(page.id, { blocks: nextBlocks.slice(0, 100) }, immediate);
  };

  const addBlock = (type: BlockType, afterIndex?: number) => {
    const newBlock: PageBlock = {
      id: createSafeId('blk'),
      type,
      content: '',
      checked: type === 'todo' ? false : undefined,
    };
    const next = [...page.blocks];
    if (afterIndex !== undefined) {
      next.splice(afterIndex + 1, 0, newBlock);
    } else {
      next.push(newBlock);
    }
    updateBlocks(next, true);
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= page.blocks.length) return;
    const next = [...page.blocks];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    updateBlocks(next, true);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      {/* Page Meta & Title */}
      <div className="space-y-4 border-b border-neutral-200 dark:border-neutral-800 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <select
              value={page.horizonTag}
              onChange={(e) =>
                void onUpdatePage(
                  page.id,
                  { horizonTag: e.target.value as PageHorizonTag },
                  true,
                )
              }
              className="px-2 py-1 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded text-neutral-700 dark:text-neutral-300"
            >
              <option value="general">General Note</option>
              <option value="daily">Daily Note</option>
              <option value="monthly">Monthly Review</option>
              <option value="yearly">Yearly Compass</option>
            </select>
            <input
              type="text"
              maxLength={20}
              value={page.dateRef}
              onChange={(e) =>
                void onUpdatePage(page.id, { dateRef: e.target.value }, false)
              }
              placeholder="Date / Year ref"
              className="w-28 px-2 py-1 text-xs font-mono bg-transparent border border-neutral-200 dark:border-neutral-800 rounded text-neutral-600 dark:text-neutral-400"
            />
          </div>

          <button
            type="button"
            onClick={() => void onDeletePage(page.id)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-neutral-500 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Page
          </button>
        </div>

        <input
          type="text"
          maxLength={200}
          value={page.title}
          onChange={(e) => void onUpdatePage(page.id, { title: e.target.value }, false)}
          placeholder="Untitled Page"
          className="w-full text-3xl sm:text-4xl font-semibold tracking-tight bg-transparent text-neutral-900 dark:text-neutral-100 focus:outline-none"
        />
      </div>

      {/* Blocks Canvas */}
      <div className="space-y-2">
        {page.blocks.map((block, index) => (
          <div
            key={block.id}
            className="group flex items-start gap-2 rounded-lg py-1 px-1.5 -mx-1.5 hover:bg-neutral-100/60 dark:hover:bg-neutral-800/30 transition-colors"
          >
            <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 flex items-center gap-0.5 pt-1 shrink-0 transition-opacity">
              <select
                value={block.type}
                onChange={(e) => {
                  const nextType = e.target.value as BlockType;
                  const next = page.blocks.map((b, i) =>
                    i === index
                      ? {
                          ...b,
                          type: nextType,
                          checked: nextType === 'todo' ? Boolean(b.checked) : undefined,
                        }
                      : b,
                  );
                  updateBlocks(next, true);
                }}
                aria-label="Block type"
                className="text-[11px] bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-700 rounded px-1 py-0.5 text-neutral-600 dark:text-neutral-300"
              >
                <option value="text">Text</option>
                <option value="heading">H2</option>
                <option value="todo">To-Do</option>
                <option value="bullet">List</option>
                <option value="callout">Callout</option>
                <option value="quote">Quote</option>
                <option value="divider">Line</option>
              </select>
              <button
                type="button"
                onClick={() => moveBlock(index, -1)}
                className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                aria-label="Move block up"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => moveBlock(index, 1)}
                className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                aria-label="Move block down"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>

            <div className="flex-1 min-w-0">
              {block.type === 'divider' ? (
                <div className="py-3">
                  <hr className="border-neutral-200 dark:border-neutral-800" />
                </div>
              ) : block.type === 'heading' ? (
                <input
                  type="text"
                  value={block.content}
                  onChange={(e) => {
                    const next = page.blocks.map((b, i) =>
                      i === index ? { ...b, content: e.target.value } : b,
                    );
                    updateBlocks(next, false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addBlock('text', index);
                    }
                  }}
                  placeholder="Section heading..."
                  className="w-full text-xl font-semibold bg-transparent text-neutral-900 dark:text-neutral-100 focus:outline-none py-1"
                />
              ) : block.type === 'todo' ? (
                <div className="flex items-start gap-2.5 py-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = page.blocks.map((b, i) =>
                        i === index ? { ...b, checked: !b.checked } : b,
                      );
                      updateBlocks(next, true);
                    }}
                    className={`mt-1 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                      block.checked
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-neutral-300 dark:border-neutral-600'
                    }`}
                  >
                    {block.checked && <Check className="w-3 h-3" />}
                  </button>
                  <input
                    type="text"
                    value={block.content}
                    onChange={(e) => {
                      const next = page.blocks.map((b, i) =>
                        i === index ? { ...b, content: e.target.value } : b,
                      );
                      updateBlocks(next, false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addBlock('todo', index);
                      }
                    }}
                    placeholder="To-do item..."
                    className={`w-full text-sm bg-transparent focus:outline-none py-0.5 ${
                      block.checked
                        ? 'line-through text-neutral-400'
                        : 'text-neutral-800 dark:text-neutral-200'
                    }`}
                  />
                </div>
              ) : block.type === 'bullet' ? (
                <div className="flex items-start gap-2.5 py-0.5">
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-neutral-400 dark:bg-neutral-500 shrink-0" />
                  <input
                    type="text"
                    value={block.content}
                    onChange={(e) => {
                      const next = page.blocks.map((b, i) =>
                        i === index ? { ...b, content: e.target.value } : b,
                      );
                      updateBlocks(next, false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addBlock('bullet', index);
                      }
                    }}
                    placeholder="List item..."
                    className="w-full text-sm bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none py-0.5"
                  />
                </div>
              ) : block.type === 'callout' ? (
                <div className="p-3.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#1B1B19]">
                  <textarea
                    rows={2}
                    value={block.content}
                    onChange={(e) => {
                      const next = page.blocks.map((b, i) =>
                        i === index ? { ...b, content: e.target.value } : b,
                      );
                      updateBlocks(next, false);
                    }}
                    placeholder="Key principle or highlight..."
                    className="w-full text-sm font-medium bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none resize-none"
                  />
                </div>
              ) : block.type === 'quote' ? (
                <div className="px-4 py-2 border-y border-neutral-200 dark:border-neutral-800 italic">
                  <textarea
                    rows={2}
                    value={block.content}
                    onChange={(e) => {
                      const next = page.blocks.map((b, i) =>
                        i === index ? { ...b, content: e.target.value } : b,
                      );
                      updateBlocks(next, false);
                    }}
                    placeholder="Quote or reflection..."
                    className="w-full text-sm bg-transparent text-neutral-700 dark:text-neutral-300 focus:outline-none resize-none"
                  />
                </div>
              ) : (
                <textarea
                  rows={Math.max(1, Math.ceil((block.content.length || 1) / 80))}
                  value={block.content}
                  onChange={(e) => {
                    const next = page.blocks.map((b, i) =>
                      i === index ? { ...b, content: e.target.value } : b,
                    );
                    updateBlocks(next, false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      addBlock('text', index);
                    }
                  }}
                  placeholder="Write something, or use the block toolbar below..."
                  className="w-full text-sm leading-relaxed bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none resize-none py-0.5"
                />
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const next = page.blocks.filter((_, i) => i !== index);
                updateBlocks(next, true);
              }}
              className="opacity-0 group-hover:opacity-100 p-1 text-neutral-400 hover:text-red-600 cursor-pointer transition-opacity"
              aria-label="Remove block"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Add Block Toolbar */}
      <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center gap-2">
        <span className="text-xs text-neutral-400 mr-1 inline-flex items-center gap-1">
          <Plus className="w-3.5 h-3.5" />
          Insert Block:
        </span>
        {BLOCK_TOOLS.map((tool) => (
          <button
            key={tool.type}
            type="button"
            onClick={() => addBlock(tool.type)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-300 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
          >
            {tool.icon}
            {tool.label}
          </button>
        ))}
      </div>
    </div>
  );
}
