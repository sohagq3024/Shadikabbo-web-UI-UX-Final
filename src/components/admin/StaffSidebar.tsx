import React, { useState } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';

export interface SidebarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  children?: SidebarItem[];
}

interface Props {
  title: string;
  items: SidebarItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onLogout: () => void;
}

/** Flat, stable staff navigation: no gradients, blur, transforms or animation. */
export const StaffSidebar: React.FC<Props> = ({ title, items, activeId, onSelect, onLogout }) => {
  const [open, setOpen] = useState<string | null>(null);
  const btn = (active: boolean) =>
    `flex w-full shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-2.5 py-2 text-left text-xs font-semibold ${
      active ? 'bg-white text-[#1f2687]' : 'text-white/85 hover:bg-white/10'
    }`;
  return (
    <aside className="w-full shrink-0 lg:sticky lg:top-20 lg:w-52 lg:self-start">
      <div className="flex flex-col rounded-lg bg-[#1f2687] p-2 text-white lg:max-h-[calc(100dvh-6rem)]">
        <p className="px-2.5 pb-2 text-sm font-bold">{title}</p>
        <nav className="flex min-h-0 gap-1 overflow-x-auto lg:flex-1 lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden" aria-label={title}>
          {items.map((item) => {
            const childActive = item.children?.some((c) => c.id === activeId) ?? false;
            if (!item.children) {
              return (
                <button key={item.id} type="button" data-testid={`tab-${item.id}`} onClick={() => onSelect(item.id)} className={btn(activeId === item.id)}>
                  {item.icon}<span className="truncate">{item.label}</span>
                </button>
              );
            }
            const expanded = open === item.id || childActive;
            return (
              <React.Fragment key={item.id}>
                <button type="button" aria-expanded={expanded} onClick={() => { setOpen(expanded && !childActive ? null : item.id); if (!childActive) onSelect(item.children![0].id); }} className={btn(childActive)}>
                  {item.icon}<span className="flex-1 truncate">{item.label}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 ${expanded ? 'rotate-180' : ''}`} />
                </button>
                {expanded && item.children.map((c) => (
                  <button key={c.id} type="button" data-testid={`tab-${c.id}`} onClick={() => onSelect(c.id)} className={`${btn(activeId === c.id)} lg:ml-3 lg:w-[calc(100%-0.75rem)]`}>
                    {c.icon}<span className="truncate">{c.label}</span>
                  </button>
                ))}
              </React.Fragment>
            );
          })}
        </nav>
        <button type="button" data-testid="button-logout" onClick={onLogout} className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700">
          <LogOut className="h-4 w-4" />Logout
        </button>
      </div>
    </aside>
  );
};
