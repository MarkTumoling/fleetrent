import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
export function SearchInput({ value, onChange, placeholder = "Search…", delay = 300, className }: { value: string; onChange: (v: string) => void; placeholder?: string | undefined; delay?: number | undefined; className?: string | undefined }) {
  const [local, setLocal] = useState(value);
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => setLocal(value), [value]);
  useEffect(() => {
    if (local === value) return;
    const t = setTimeout(() => cb.current(local), delay);
    return () => clearTimeout(t);
  }, [local, value, delay]);
  return (
    <div className={`relative ${className ?? ""}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={local} onChange={(e) => setLocal(e.target.value)} placeholder={placeholder} className="bg-card pl-9 pr-8" aria-label={placeholder} />
      {local && (
        <button type="button" onClick={() => { setLocal(""); cb.current(""); }} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground" aria-label="Clear search">
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
