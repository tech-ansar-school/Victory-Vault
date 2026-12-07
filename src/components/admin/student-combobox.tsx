import { useState } from "react";
import { Check, CaretUpDown } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useStore, Student } from "@/lib/store";

export function StudentCombobox({
  value,
  onChange,
  onSelectStudent,
}: {
  value: string;
  onChange: (val: string) => void;
  onSelectStudent?: (s: Student) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const students = useStore((s) => s.students);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal bg-background"
        >
          {value || "Select or type a student..."}
          <CaretUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-full p-0"
        align="start"
        style={{ width: "var(--radix-popover-trigger-width)" }}
      >
        <Command>
          <CommandInput
            placeholder="Search students..."
            value={search}
            onValueChange={(val) => {
              setSearch(val);
              onChange(val); // Update the parent form name so it captures new typing
            }}
          />
          <CommandList>
            <CommandEmpty className="p-2 text-sm text-center">
              <span className="text-muted-foreground block mb-2">No student found.</span>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => {
                  onChange(search);
                  setOpen(false);
                }}
              >
                Add new student "{search}"
              </Button>
            </CommandEmpty>
            <CommandGroup>
              {students.map((student) => (
                <CommandItem
                  key={student.id}
                  value={student.name}
                  onSelect={() => {
                    onChange(student.name);
                    onSelectStudent?.(student);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value.toLowerCase() === student.name.toLowerCase()
                        ? "opacity-100"
                        : "opacity-0",
                    )}
                  />
                  {student.name}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {student.division} {student.section && `- ${student.section}`}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
