"use client";

import React, { createContext, useContext, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface NavContextValue {
  activeValue: string | null;
  setActiveValue: (v: string | null) => void;
  hoveredItem: string | null;
  setHoveredItem: (v: string | null) => void;
  springStiffness: number;
  springDamping: number;
  viewportClassName?: string;
  listId: string;
}

const NavContext = createContext<NavContextValue | null>(null);

function useNavContext() {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("MotionNavigationMenu components must be used inside <MotionNavigationMenu>");
  return ctx;
}

export function MotionNavigationMenu({
  children,
  className,
  viewportClassName,
  springStiffness = 350,
  springDamping = 32,
}: {
  children: React.ReactNode;
  className?: string;
  viewportClassName?: string;
  springStiffness?: number;
  springDamping?: number;
}) {
  const [activeValue, setActiveValue] = useState<string | null>(null);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listId = useId();

  const cancelClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      setActiveValue(null);
      setHoveredItem(null);
    }, 120);
  };

  return (
    <NavContext.Provider
      value={{
        activeValue,
        setActiveValue: (v) => {
          cancelClose();
          setActiveValue(v);
        },
        hoveredItem,
        setHoveredItem: (v) => {
          cancelClose();
          setHoveredItem(v);
        },
        springStiffness,
        springDamping,
        viewportClassName,
        listId,
      }}
    >
      <nav
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
        className={cn("relative z-50 flex items-center", className)}
      >
        {children}
      </nav>
    </NavContext.Provider>
  );
}

export function MotionNavigationMenuList({
  children,
  className,
  highlightClassName,
}: {
  children: React.ReactNode;
  className?: string;
  highlightClassName?: string;
}) {
  return (
    <ListHighlightContext.Provider value={highlightClassName || "bg-[var(--accent-cyan)]/10 rounded-lg"}>
      <ul className={cn("relative flex items-center gap-1", className)}>{children}</ul>
    </ListHighlightContext.Provider>
  );
}

const ListHighlightContext = createContext<string>("bg-[var(--accent-cyan)]/10 rounded-lg");
const ItemValueContext = createContext<string | undefined>(undefined);

export function MotionNavigationMenuItem({
  children,
  value,
  className,
}: {
  children: React.ReactNode;
  value?: string;
  className?: string;
}) {
  const autoId = useId();
  const itemKey = value ?? autoId;
  const { setActiveValue, hoveredItem, setHoveredItem, springStiffness, springDamping, listId } =
    useNavContext();
  const highlightClassName = useContext(ListHighlightContext);
  const isHovered = hoveredItem === itemKey;

  return (
    <ItemValueContext.Provider value={value}>
      <li
        onMouseEnter={() => {
          setHoveredItem(itemKey);
          setActiveValue(value ?? null);
        }}
        className={cn("relative flex items-center", className)}
      >
        {isHovered && (
          <motion.span
            layoutId={`nav-pill-${listId}`}
            transition={{ type: "spring", stiffness: springStiffness, damping: springDamping }}
            className={cn("pointer-events-none absolute inset-0", highlightClassName)}
          />
        )}
        <div className="relative z-10">{children}</div>
      </li>
    </ItemValueContext.Provider>
  );
}

export function MotionNavigationMenuTrigger({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const value = useContext(ItemValueContext);
  const { activeValue, setActiveValue } = useNavContext();
  const isOpen = Boolean(value && activeValue === value);

  return (
    <button
      type="button"
      onClick={() => setActiveValue(isOpen ? null : value ?? null)}
      aria-expanded={isOpen}
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]",
        isOpen && "text-[var(--text-primary)]",
        className
      )}
    >
      <span>{children}</span>
      <ChevronDown
        className={cn("h-3.5 w-3.5 transition-transform duration-200", isOpen && "rotate-180")}
        strokeWidth={1.5}
      />
    </button>
  );
}

export function MotionNavigationMenuContent({
  children,
  className,
  highlightClassName,
}: {
  children: React.ReactNode;
  className?: string;
  highlightClassName?: string;
}) {
  const value = useContext(ItemValueContext);
  const { activeValue, springStiffness, springDamping, viewportClassName } = useNavContext();
  const isOpen = Boolean(value && activeValue === value);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.98 }}
          transition={{ type: "spring", stiffness: springStiffness, damping: springDamping }}
          className="absolute right-0 top-full pt-2"
        >
          <div
            className={cn(
              "rounded-xl border border-[var(--border-subtle)]/70 bg-[var(--bg-surface)] p-2 shadow-xl",
              viewportClassName,
              className
            )}
          >
            <ContentHighlightContext.Provider
              value={
                highlightClassName ||
                "hover:bg-[var(--accent-cyan)]/15 hover:ring-1 hover:ring-[var(--accent-cyan)]/30 rounded-lg"
              }
            >
              {children}
            </ContentHighlightContext.Provider>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const ContentHighlightContext = createContext<string>("");

export function MotionNavigationMenuLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const contentHighlight = useContext(ContentHighlightContext);
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col rounded-lg px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]",
        contentHighlight,
        className
      )}
    >
      {children}
    </Link>
  );
}

export function MotionNavigationMenuIndicator() {
  return null;
}
